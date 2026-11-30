import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../../components/AppText';
import { confirmOpenUrl } from '../../lib/confirm';
import { useOpenSite } from '../../lib/useOpenSite';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { Icon } from '../../components/Icon';
import { Badge, Card, Chip, H1, Muted, PricePill, RatesCredit, Screen, Segmented } from '../../components/ui';
import { useCountryCatalog } from '../../lib/catalog';
import { liveFeatures, searchPlaces, useLiveEvents } from '../../lib/live';
import { overlapsTrip, type Diet, type Restaurant } from '../../data/tokyo';
import { pick, useT, type StringKey } from '../../i18n';
import { useAppStore } from '../../state/useAppStore';
import { useTheme } from '../../theme';

const dietLabels: { id: Diet; key: StringKey }[] = [
  { id: 'halal', key: 'halal' },
  { id: 'vegetarian', key: 'vegetarian' },
  { id: 'vegan', key: 'vegan' },
  { id: 'gluten_free', key: 'glutenFree' },
];

export default function Explore() {
  const { t, tf, lang } = useT();
  const { colors, palette, isDark } = useTheme();
  const openSite = useOpenSite();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [section, setSection] = useState<'food' | 'events'>(params.tab === 'events' ? 'events' : 'food');
  const [mode, setMode] = useState<'familiar' | 'local'>('familiar');
  const [openOnly, setOpenOnly] = useState(false);
  const [near, setNear] = useState(false);
  const home = useAppStore((s) => s.homeIso2);
  const dest = useAppStore((s) => s.destIso2);
  const { loading: catalogLoading, cities, mainCity, places: restaurants, events: baseEvents } = useCountryCatalog(dest, home, lang);
  const [cityFilter, setCityFilter] = useState<string>('all');
  const [lastDest, setLastDest] = useState(dest);
  if (dest !== lastDest) {
    setLastDest(dest);
    setCityFilter('all');
  }
  const activeCity = cities.find((c) => c.slug === cityFilter) ?? mainCity;
  const cityName = pick(activeCity.name, lang);
  const diets = useAppStore((s) => s.diets);
  const toggleDiet = useAppStore((s) => s.toggleDiet);
  const saved = useAppStore((s) => s.saved);
  const toggleSaved = useAppStore((s) => s.toggleSaved);
  const trip = useAppStore((s) => s.trip);
  const [tripOnly, setTripOnly] = useState(true);
  const liveEvents = useLiveEvents(dest);
  const shownEvents = [...liveEvents, ...baseEvents]
    .filter((e) => !tripOnly || overlapsTrip(e, trip))
    .sort((a, b) => a.start.localeCompare(b.start));
  // Live Google results are asked for on tap only: every search counts against a small daily allowance.
  const [live, setLive] = useState(false);
  const [found, setFound] = useState<{ key: string; list: Restaurant[] | null }>({ key: '', list: null });

  // Follow the ?tab= link when it changes (e.g. Home → "Festivals"), adjusting state during render.
  const [lastTabParam, setLastTabParam] = useState(params.tab);
  if (params.tab !== lastTabParam) {
    setLastTabParam(params.tab);
    setSection(params.tab === 'events' ? 'events' : 'food');
  }

  // Real places have no opening hours or distances yet, so those filters only apply where the data exists.
  const query = (mode === 'familiar' ? restaurants.find((r) => r.mode === 'familiar')?.kind.en : undefined) ?? mainCity.cuisines[0].en;
  const cuisine = query.replace(/\(.*?\)/g, '').replace(/[^\p{L}\p{M} &'’-]+/gu, ' ').trim().slice(0, 40);
  const liveKey = `${dest}:${mode}:${cuisine}:${lang}:${diets.join(',')}`;
  useEffect(() => {
    if (!live) return;
    let cancelled = false;
    // Waits a moment, so that tapping several diet filters sends one search.
    const timer = setTimeout(() => {
      searchPlaces(dest, cuisine, mode, diets, lang).then((list) => { if (!cancelled) setFound({ key: liveKey, list }); });
    }, 900);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [live, liveKey, dest, cuisine, mode, diets, lang]);
  const liveReady = live && found.key === liveKey;
  const showLive = liveReady && found.list !== null;
  const inMode = useMemo(() => {
    if (showLive && found.list) return found.list;
    return restaurants.filter((r) => r.mode === mode && (cityFilter === 'all' || !r.citySlug || r.citySlug === cityFilter));
  }, [restaurants, mode, cityFilter, showLive, found.list]);
  const hasOpen = inMode.some((r) => r.openNow !== undefined);
  const hasDistance = inMode.some((r) => r.distanceM !== undefined);
  const list = useMemo(
    () =>
      inMode
        .filter((r) => !openOnly || !hasOpen || r.openNow)
        .filter((r) => !near || !hasDistance || (r.distanceM !== undefined && r.distanceM <= 1000))
        .filter((r) => diets.every((d) => r.diets.includes(d))),
    [inMode, hasOpen, hasDistance, openOnly, near, diets]
  );

  const fmtDist = (m: number) => (m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`);

  return (
    <Screen>
      <H1>{t('exploreTitle')}</H1>
      <View style={[styles.tabs, { backgroundColor: colors.segmentBg }]} accessibilityRole="tablist">
        {(['food', 'events'] as const).map((s) => {
          const on = section === s;
          return (
            <Pressable
              key={s}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => setSection(s)}
              style={({ pressed }) => [
                styles.tab,
                on && { backgroundColor: palette.royalBlue },
                !on && pressed && { opacity: 0.72 },
              ]}
            >
              <Text style={[styles.tabText, { color: colors.textMuted }, on && { color: '#FFFFFF', fontWeight: '700' }]}>{t(s)}</Text>
            </Pressable>
          );
        })}
      </View>

      {section === 'food' ? (
        <>
          <Segmented tall value={mode} onChange={setMode} options={[
            { value: 'familiar', label: t('familiar'), sub: t('familiarSub') },
            { value: 'local', label: t('local'), sub: t('localSub') },
          ]} />
          {cities.length > 1 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              <Chip label={t('allCities')} on={cityFilter === 'all'} onPress={() => setCityFilter('all')} />
              {cities.map((c) => (
                <Chip key={c.slug} label={pick(c.name, lang)} on={cityFilter === c.slug} onPress={() => setCityFilter(c.slug)} />
              ))}
            </ScrollView>
          )}
          <View style={styles.filters}>
            {liveFeatures.places && <Chip label={t('liveResults')} on={live} onPress={() => setLive(!live)} />}
            {hasOpen && <Chip label={t('openNow')} on={openOnly} onPress={() => setOpenOnly(!openOnly)} />}
            {hasDistance && <Chip label={t('within1km')} on={near} onPress={() => setNear(!near)} />}
            {dietLabels.map((d) => (
              <Chip key={d.id} label={t(d.key)} on={diets.includes(d.id)} onPress={() => toggleDiet(d.id)} />
            ))}
          </View>
          {catalogLoading && <ActivityIndicator color={palette.royalBlue} />}
          {live && !liveReady && <ActivityIndicator color={palette.tealStrong} />}
          {liveReady && !showLive && <Muted>{t('liveUnavailable')}</Muted>}
          {showLive && <Muted>Google Maps</Muted>}
          <Muted>{tf(mode === 'familiar' ? 'familiarCaption' : 'localCaption', { city: cityName })}</Muted>
          {list.length === 0 && <Card><Muted>{t('noResults')}</Muted></Card>}
          {list.map((r) => {
            const isSaved = saved.restaurants.includes(r.id);
            return (
              <Pressable key={r.id} accessibilityRole="link" accessibilityLabel={r.name} onPress={() => openSite(r.name, r.website)}>
              <Card style={{ flexDirection: 'row', gap: 14, padding: 14 }}>
                {r.photo !== undefined
                  ? <Image source={r.photo} placeholder={r.fallbackPhoto} placeholderContentFit="cover" transition={180} style={[styles.thumb, { backgroundColor: colors.surfaceSubtle }]} contentFit="cover" accessibilityLabel={r.name} />
                  : <View style={[styles.thumb, { backgroundColor: colors.surfaceSubtle }]}><Icon name="food" size={26} color={colors.textMuted} strokeWidth={1.6} /></View>}
                <View style={{ flex: 1, gap: 5 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <Text style={[styles.name, { color: colors.text }]}>{r.name}</Text>
                    {r.top && <Badge label={t('topRated')} bg={palette.lavender} fg={palette.lavenderInk} />}
                  </View>
                  <Muted>
                    {pick(r.kind, lang)}
                    {r.area && ` · ${r.area}`}
                    {r.distanceM !== undefined && ` · ${fmtDist(r.distanceM)}`}
                    {r.rating !== undefined && <> · <Text style={{ fontWeight: '600', color: colors.text }}>★ {r.rating.toFixed(1).replace('.', ',')}</Text> ({r.reviews})</>}
                  </Muted>
                  {r.about && <Text style={[styles.about, { color: colors.textMuted }]} numberOfLines={2}>{pick(r.about, lang)}</Text>}
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: 2 }}>
                    {r.price && <PricePill price={r.price} />}
                    {r.openNow && <Text style={[styles.open, { color: palette.tealStrong }]}>{t('open')}</Text>}
                    {r.website && <View style={styles.site}><Text style={[styles.open, { color: colors.link }]}>{t('openSite')}</Text><Icon name="external" size={12} color={colors.link} /></View>}
                  </View>
                </View>
                {/* Google's data may not be kept, so live results cannot be saved. */}
                {!r.id.startsWith('google:') && <Pressable accessibilityRole="button" accessibilityLabel={isSaved ? t('saved') : t('save')} accessibilityState={{ selected: isSaved }}
                  onPress={(ev) => { ev.stopPropagation?.(); toggleSaved('restaurants', r.id); }}
                  style={({ pressed }) => [styles.save, pressed && { opacity: 0.7 }]}>
                  <Icon name="bookmark" size={20} color={isSaved ? palette.royalBlue : colors.textMuted} fill={isSaved ? palette.royalBlue : 'none'} strokeWidth={1.7} />
                </Pressable>}
              </Card>
              </Pressable>
            );
          })}
        </>
      ) : (
        <>
        <View style={styles.filters}>
          <Chip label={t('tripDatesOnly')} on={tripOnly} onPress={() => setTripOnly(!tripOnly)} />
        </View>
        {shownEvents.length === 0 && <Card><Muted>{t('noEvents')}</Muted></Card>}
        {shownEvents.map((e) => {
          const isSaved = saved.events.includes(e.id);
          return (
            <Pressable key={e.id} accessibilityRole="link" accessibilityLabel={pick(e.title, lang)} onPress={() => openSite(pick(e.title, lang), e.website ?? e.ticketUrl)}>
            <Card style={{ gap: 10 }}>
              {e.photo !== undefined && <Image source={e.photo} placeholder={e.fallbackPhoto} placeholderContentFit="cover" transition={180} style={[styles.banner, { backgroundColor: colors.surfaceSubtle }]} contentFit="cover" accessibilityLabel={pick(e.title, lang)} />}
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <View style={styles.dateRow}>
                  <Icon name="calendar" size={14} color={colors.textMuted} strokeWidth={1.65} />
                  <Text style={[styles.dateText, { color: colors.textMuted }]}>{pick(e.date, lang)}</Text>
                </View>
                {!e.id.startsWith('tm-') && <Pressable accessibilityRole="button" accessibilityLabel={isSaved ? t('saved') : t('save')}
                  onPress={(ev) => { ev.stopPropagation?.(); toggleSaved('events', e.id); }}
                  style={({ pressed }) => [styles.save, pressed && { opacity: 0.7 }]}>
                  <Icon name="bookmark" size={20} color={isSaved ? palette.royalBlue : colors.textMuted} fill={isSaved ? palette.royalBlue : 'none'} strokeWidth={1.7} />
                </Pressable>}
              </View>
              <Text style={[styles.name, { color: colors.text }]}>{pick(e.title, lang)}</Text>
              <Muted>{pick(e.category, lang)}{e.venue && ` · ${e.venue}`}</Muted>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginTop: 2 }}>
                {e.price && <PricePill price={e.price} />}
                {e.website && <View style={styles.site}><Text style={[styles.open, { color: colors.link }]}>{t('openSite')}</Text><Icon name="external" size={12} color={colors.link} /></View>}
                {e.ticketUrl && (
                  <Pressable accessibilityRole="link"
                    onPress={() => confirmOpenUrl(e.ticketUrl!, t('leaveTitle'), t('leaveBody'), t('cancel'), t('continueBtn'))}
                    style={({ pressed }) => [
                      styles.ticket,
                      { backgroundColor: isDark ? '#0D0D12' : '#17161B' },
                      isDark && { borderWidth: 1, borderColor: colors.border },
                      pressed && { opacity: 0.84 },
                    ]}>
                    <Text style={styles.ticketText}>{t('buyTicket')}</Text>
                    <View style={[styles.ticketIcon, { backgroundColor: palette.lime }]}>
                      <Icon name="external" size={12} color="#17161B" strokeWidth={2} />
                    </View>
                  </Pressable>
                )}
              </View>
            </Card>
            </Pressable>
          );
        })}
        </>
      )}
      <RatesCredit />
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', borderRadius: 16, padding: 4, gap: 4 },
  tab: { flex: 1, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tabText: { fontSize: 14, fontWeight: '600' },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  thumb: { width: 76, height: 76, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  banner: { width: '100%', aspectRatio: 16 / 9, borderRadius: 14 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dateText: { fontSize: 12.5, fontWeight: '600' },
  name: { fontSize: 15.5, fontWeight: '700' },
  about: { fontSize: 13, lineHeight: 18 },
  open: { fontSize: 12, fontWeight: '600' },
  site: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  save: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  ticket: { height: 40, paddingLeft: 14, paddingRight: 8, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 8 },
  ticketIcon: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  ticketText: { color: '#FFFFFF', fontWeight: '600', fontSize: 13.5 },
});

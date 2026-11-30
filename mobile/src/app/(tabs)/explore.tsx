import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../../components/AppText';
import { confirmOpenUrl } from '../../lib/confirm';
import { useOpenSite } from '../../lib/useOpenSite';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { Icon } from '../../components/Icon';
import { Badge, Card, Chip, H1, Muted, PricePill, RatesCredit, Screen, Segmented } from '../../components/ui';
import { eventsFor, findCity, restaurantsFor } from '../../data/cities';
import { useRemoteCatalog } from '../../lib/catalog';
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
  const { colors, palette } = useTheme();
  const openSite = useOpenSite();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [section, setSection] = useState<'food' | 'events'>(params.tab === 'events' ? 'events' : 'food');
  const [mode, setMode] = useState<'familiar' | 'local'>('familiar');
  const [openOnly, setOpenOnly] = useState(false);
  const [near, setNear] = useState(false);
  const home = useAppStore((s) => s.homeIso2);
  const dest = useAppStore((s) => s.destIso2);
  const { dbPlaces, dbEvents } = useRemoteCatalog(dest, home);
  const restaurants = useMemo(() => {
    const base = restaurantsFor(home, dest, lang);
    const seen = new Set(base.map((r) => `${r.mode}:${r.name.toLowerCase()}`));
    const extra = dbPlaces.filter((r) => !seen.has(`${r.mode}:${r.name.toLowerCase()}`));
    return [...base, ...extra];
  }, [home, dest, lang, dbPlaces]);
  const cityName = pick(findCity(dest).name, lang);
  const diets = useAppStore((s) => s.diets);
  const toggleDiet = useAppStore((s) => s.toggleDiet);
  const saved = useAppStore((s) => s.saved);
  const toggleSaved = useAppStore((s) => s.toggleSaved);
  const trip = useAppStore((s) => s.trip);
  const [tripOnly, setTripOnly] = useState(true);
  const liveEvents = useLiveEvents(dest);
  const baseEvents = useMemo(() => {
    const local = eventsFor(dest);
    const seen = new Set(local.map((e) => e.id));
    return [...local, ...dbEvents.filter((e) => !seen.has(e.id))];
  }, [dest, dbEvents]);
  const shownEvents = [...liveEvents, ...baseEvents].filter((e) => !tripOnly || overlapsTrip(e, trip)).sort((a, b) => a.start.localeCompare(b.start));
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
  const query = (mode === 'familiar' ? restaurants.find((r) => r.mode === 'familiar')?.kind.en : undefined) ?? findCity(dest).cuisines[0].en;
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
  const inMode = useMemo(() => (showLive && found.list ? found.list : restaurants.filter((r) => r.mode === mode)), [restaurants, mode, showLive, found.list]);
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
      <View style={[styles.tabs, { borderBottomColor: colors.border }]} accessibilityRole="tablist">
        {(['food', 'events'] as const).map((s) => (
          <Pressable key={s} accessibilityRole="tab" accessibilityState={{ selected: section === s }} onPress={() => setSection(s)}
            style={[styles.tab, section === s && { borderBottomColor: palette.oceanTeal }]}>
            <Text style={[styles.tabText, { color: colors.textMuted }, section === s && { color: colors.text, fontWeight: '700' }]}>{t(s)}</Text>
          </Pressable>
        ))}
      </View>

      {section === 'food' ? (
        <>
          <Segmented tall value={mode} onChange={setMode} options={[
            { value: 'familiar', label: t('familiar'), sub: t('familiarSub') },
            { value: 'local', label: t('local'), sub: t('localSub') },
          ]} />
          <View style={styles.filters}>
            {liveFeatures.places && <Chip label={t('liveResults')} on={live} onPress={() => setLive(!live)} />}
            {hasOpen && <Chip label={t('openNow')} on={openOnly} onPress={() => setOpenOnly(!openOnly)} />}
            {hasDistance && <Chip label={t('within1km')} on={near} onPress={() => setNear(!near)} />}
            {dietLabels.map((d) => (
              <Chip key={d.id} label={t(d.key)} on={diets.includes(d.id)} onPress={() => toggleDiet(d.id)} />
            ))}
          </View>
          {live && !liveReady && <ActivityIndicator color={palette.tealStrong} />}
          {liveReady && !showLive && <Muted>{t('liveUnavailable')}</Muted>}
          {showLive && <Muted>Google Maps</Muted>}
          <Muted>{tf(mode === 'familiar' ? 'familiarCaption' : 'localCaption', { city: cityName })}</Muted>
          {list.length === 0 && <Card><Muted>{t('noResults')}</Muted></Card>}
          {list.map((r) => {
            const isSaved = saved.restaurants.includes(r.id);
            return (
              <Pressable key={r.id} accessibilityRole="link" accessibilityLabel={r.name} onPress={() => openSite(r.name, r.website)}>
              <Card style={{ flexDirection: 'row', gap: 12, padding: 12 }}>
                {r.photo !== undefined
                  ? <Image source={r.photo} placeholder={r.fallbackPhoto} placeholderContentFit="cover" transition={180} style={[styles.thumb, { backgroundColor: palette.tealTint }]} contentFit="cover" accessibilityLabel={r.name} />
                  : <View style={[styles.thumb, { backgroundColor: palette.tealTint }]}><Icon name="food" size={28} color={palette.tealStrong} strokeWidth={1.6} /></View>}
                <View style={{ flex: 1, gap: 5 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <Text style={[styles.name, { color: colors.text }]}>{r.name}</Text>
                    {r.top && <Badge label={t('topRated')} bg={palette.warmCoral} fg="#000000" />}
                  </View>
                  <Muted>
                    {pick(r.kind, lang)}
                    {r.area && ` · ${r.area}`}
                    {r.distanceM !== undefined && ` · ${fmtDist(r.distanceM)}`}
                    {r.rating !== undefined && <> · <Text style={{ fontWeight: '600', color: colors.text }}>★ {r.rating.toFixed(1).replace('.', ',')}</Text> ({r.reviews})</>}
                  </Muted>
                  {r.about && <Text style={[styles.about, { color: colors.text }]} numberOfLines={2}>{pick(r.about, lang)}</Text>}
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    {r.price && <PricePill price={r.price} />}
                    {r.openNow && <Text style={[styles.open, { color: palette.tealStrong }]}>{t('open')}</Text>}
                    {r.website && <View style={styles.site}><Text style={[styles.open, { color: palette.tealStrong }]}>{t('openSite')}</Text><Icon name="external" size={12} color={palette.tealStrong} /></View>}
                  </View>
                </View>
                {/* Google's data may not be kept, so live results cannot be saved. */}
                {!r.id.startsWith('google:') && <Pressable accessibilityRole="button" accessibilityLabel={isSaved ? t('saved') : t('save')} accessibilityState={{ selected: isSaved }}
                  onPress={() => toggleSaved('restaurants', r.id)} style={styles.save}>
                  <Icon name="bookmark" size={20} color={isSaved ? palette.tealStrong : colors.textMuted} fill={isSaved ? palette.pricePillBg : 'none'} />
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
            <Card>
              {e.photo !== undefined && <Image source={e.photo} placeholder={e.fallbackPhoto} placeholderContentFit="cover" transition={180} style={[styles.banner, { backgroundColor: palette.tealTint }]} contentFit="cover" accessibilityLabel={pick(e.title, lang)} />}
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Badge label={pick(e.date, lang)} bg={colors.solidDangerBg} fg="#fff" />
                {!e.id.startsWith('tm-') && <Pressable accessibilityRole="button" accessibilityLabel={isSaved ? t('saved') : t('save')} onPress={() => toggleSaved('events', e.id)} style={styles.save}>
                  <Icon name="bookmark" size={20} color={isSaved ? palette.tealStrong : colors.textMuted} fill={isSaved ? palette.pricePillBg : 'none'} />
                </Pressable>}
              </View>
              <Text style={[styles.name, { color: colors.text }]}>{pick(e.title, lang)}</Text>
              <Muted>{pick(e.category, lang)}{e.venue && ` · ${e.venue}`}</Muted>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                {e.price && <PricePill price={e.price} />}
                {e.website && <View style={styles.site}><Text style={[styles.open, { color: palette.tealStrong }]}>{t('openSite')}</Text><Icon name="external" size={12} color={palette.tealStrong} /></View>}
                {e.ticketUrl && (
                  <Pressable accessibilityRole="link"
                    onPress={() => confirmOpenUrl(e.ticketUrl!, t('leaveTitle'), t('leaveBody'), t('cancel'), t('continueBtn'))}
                    style={[styles.ticket, { backgroundColor: colors.solidDangerBg }]}>
                    <Text style={styles.ticketText}>{t('buyTicket')}</Text>
                    <Icon name="external" size={14} color="#fff" strokeWidth={2.4} />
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
  tabs: { flexDirection: 'row', gap: 24, borderBottomWidth: 1 },
  tab: { height: 40, justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: 'transparent' },
  tabText: { fontSize: 15, fontWeight: '500' },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  thumb: { width: 72, height: 72, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  banner: { width: '100%', aspectRatio: 16 / 9, borderRadius: 12 },
  name: { fontSize: 15, fontWeight: '700' },
  about: { fontSize: 13, lineHeight: 18 },
  open: { fontSize: 12, fontWeight: '600' },
  site: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  save: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  ticket: { height: 40, paddingHorizontal: 14, borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 6 },
  ticketText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});

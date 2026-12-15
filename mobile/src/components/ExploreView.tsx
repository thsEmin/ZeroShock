import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useToggleSaved } from '../lib/saved';
import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { Text } from './AppText';
import { confirmOpenUrl } from '../lib/confirm';
import { useOpenSite } from '../lib/useOpenSite';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { DropdownSelect, type DropdownOption } from './DropdownSelect';
import { Icon } from './Icon';
import { Card, Chip, EmptyState, Grid, H1, LoadingBlock, Muted, PricePill, RatesCredit, Screen, Segmented, TopRatedIcon } from './ui';
import { useCountryCatalog } from '../lib/catalog';
import { liveFeatures, searchPlaces, useLiveEvents } from '../lib/live';
import { km } from '../lib/optimizer';
import { overlapsTrip, type Diet, type Restaurant } from '../data/tokyo';
import type { ClothingCategory, MusicCategory } from '../data/discoverExtra';
import { pick, useT, type StringKey } from '../i18n';
import { useAppStore } from '../state/useAppStore';
import { useTheme } from '../theme';

type SortMode = 'recommended' | 'nearest' | 'popular' | 'affordable' | 'topRated';
type ExploreSection = 'food' | 'events' | 'clothing' | 'music';

const CLOTHING_FILTERS: { id: ClothingCategory; key: StringKey }[] = [
  { id: 'traditional', key: 'clothingTraditional' },
  { id: 'modern', key: 'clothingModern' },
  { id: 'market', key: 'clothingMarket' },
];

const MUSIC_FILTERS: { id: MusicCategory; key: StringKey }[] = [
  { id: 'traditional', key: 'musicTraditional' },
  { id: 'live', key: 'musicLive' },
  { id: 'venue', key: 'musicVenue' },
];

const dietLabels: { id: Diet; key: StringKey }[] = [
  { id: 'halal', key: 'halal' },
  { id: 'vegetarian', key: 'vegetarian' },
  { id: 'vegan', key: 'vegan' },
  { id: 'gluten_free', key: 'glutenFree' },
];

export function ExploreView({ switcher }: { switcher?: ReactNode }) {
  const { t, tf, lang } = useT();
  const { colors, palette, isDark } = useTheme();
  const openSite = useOpenSite();
  const params = useLocalSearchParams<{ tab?: string }>();
  const initialSection: ExploreSection =
    params.tab === 'events' || params.tab === 'clothing' || params.tab === 'music' ? params.tab : 'food';
  const [section, setSection] = useState<ExploreSection>(initialSection);
  const [mode, setMode] = useState<'familiar' | 'local'>('familiar');
  const [openOnly, setOpenOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortMode>('recommended');
  const [discoverCat, setDiscoverCat] = useState<string>('all');
  const home = useAppStore((s) => s.homeIso2);
  const dest = useAppStore((s) => s.destIso2);
  const { loading: catalogLoading, cities, mainCity, places: restaurants, events: baseEvents, discover } = useCountryCatalog(dest, home, lang);
  const [cityFilter, setCityFilter] = useState<string>('all');
  const [lastDest, setLastDest] = useState(dest);
  if (dest !== lastDest) {
    setLastDest(dest);
    setCityFilter('all');
    setDiscoverCat('all');
  }
  const activeCity = cities.find((c) => c.slug === cityFilter) ?? mainCity;
  const cityName = cityFilter === 'all' && cities.length > 1 ? pick(cities[0].name, lang) : pick(activeCity.name, lang);
  const diets = useAppStore((s) => s.diets);
  const toggleDiet = useAppStore((s) => s.toggleDiet);
  const clearDiets = useAppStore((s) => s.clearDiets);
  const saved = useAppStore((s) => s.saved);
  const toggleSaved = useToggleSaved();
  const markActivity = useAppStore((s) => s.markActivity);
  const trip = useAppStore((s) => s.trip);
  const [tripOnly, setTripOnly] = useState(true);
  const liveEvents = useLiveEvents(dest);
  const shownEvents = useMemo(
    () =>
      [...liveEvents, ...baseEvents]
        .filter((e) => cityFilter === 'all' || !('citySlug' in e) || !e.citySlug || e.citySlug === cityFilter)
        .filter((e) => !tripOnly || overlapsTrip(e, trip))
        .sort((a, b) => a.start.localeCompare(b.start)),
    [liveEvents, baseEvents, cityFilter, tripOnly, trip]
  );

  const cityOptions = useMemo<DropdownOption<string>[]>(
    () => [
      { value: 'all', label: t('allCities') },
      ...cities.map((c) => ({ value: c.slug, label: pick(c.name, lang) })),
    ],
    [cities, lang, t]
  );

  const sortOptions = useMemo<DropdownOption<SortMode>[]>(
    () => [
      { value: 'recommended', label: t('sortRecommended') },
      { value: 'nearest', label: t('sortNearest') },
      { value: 'popular', label: t('sortPopular') },
      { value: 'affordable', label: t('sortAffordable') },
      { value: 'topRated', label: t('sortTopRated') },
    ],
    [t]
  );

  // Live Google results are asked for on tap only: every search counts against a small daily allowance.
  const [live, setLive] = useState(false);
  const [found, setFound] = useState<{ key: string; list: Restaurant[] | null }>({ key: '', list: null });

  // Follow the ?tab= link when it changes (e.g. Home → "Festivals"), adjusting state during render.
  const [lastTabParam, setLastTabParam] = useState(params.tab);
  if (params.tab !== lastTabParam) {
    setLastTabParam(params.tab);
    setSection(
      params.tab === 'events' || params.tab === 'clothing' || params.tab === 'music' ? params.tab : 'food'
    );
    setDiscoverCat('all');
  }

  const query = (mode === 'familiar' ? restaurants.find((r) => r.mode === 'familiar')?.kind.en : undefined) ?? mainCity.cuisines[0].en;
  const cuisine = query.replace(/\(.*?\)/g, '').replace(/[^\p{L}\p{M} &'’-]+/gu, ' ').trim().slice(0, 40);
  const liveKey = `${dest}:${mode}:${cuisine}:${lang}:${diets.join(',')}`;
  useEffect(() => {
    if (!live) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      searchPlaces(dest, cuisine, mode, diets, lang).then((list) => { if (!cancelled) setFound({ key: liveKey, list }); });
    }, 900);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [live, liveKey, dest, cuisine, mode, diets, lang]);
  const liveReady = live && found.key === liveKey;
  const showLive = liveReady && found.list !== null;
  const inMode = useMemo(() => {
    if (showLive && found.list) return found.list;
    const cityCenters = new Map(cities.map((c) => [c.slug, c.center]));
    return restaurants
      .filter((r) => r.mode === mode && (cityFilter === 'all' || !r.citySlug || r.citySlug === cityFilter))
      .map((r) => {
        if (r.distanceM !== undefined || r.lat == null || r.lng == null) return r;
        const ref = (r.citySlug ? cityCenters.get(r.citySlug) : undefined) ?? activeCity.center;
        const distM = Math.round(km(ref, { lat: r.lat, lng: r.lng }) * 1000);
        return { ...r, distanceM: distM };
      });
  }, [restaurants, cities, activeCity.center, mode, cityFilter, showLive, found.list]);

  const list = useMemo(() => {
    const filtered = inMode
      .filter((r) => !openOnly || r.openNow === true)
      .filter((r) => diets.every((d) => r.diets.includes(d)));
    const copy = [...filtered];
    if (sortBy === 'nearest') {
      copy.sort((a, b) => (a.distanceM ?? 999999) - (b.distanceM ?? 999999));
    } else if (sortBy === 'popular') {
      copy.sort((a, b) => ((b.reviews ?? 0) - (a.reviews ?? 0)) || ((b.rating ?? 0) - (a.rating ?? 0)));
    } else if (sortBy === 'affordable') {
      copy.sort((a, b) => (a.price?.amount ?? 999999) - (b.price?.amount ?? 999999));
    } else if (sortBy === 'topRated') {
      copy.sort((a, b) => ((b.rating ?? 0) - (a.rating ?? 0)) || ((b.reviews ?? 0) - (a.reviews ?? 0)));
    }
    return copy;
  }, [inMode, openOnly, diets, sortBy]);

  const shownDiscover = useMemo(() => {
    if (section !== 'clothing' && section !== 'music') return [];
    const cityCenters = new Map(cities.map((c) => [c.slug, c.center]));
    const rows = discover
      .filter((d) => d.kind === section)
      .filter((d) => cityFilter === 'all' || !d.citySlug || d.citySlug === cityFilter)
      .filter((d) => discoverCat === 'all' || d.category === discoverCat)
      .filter((d) => !openOnly || d.openNow === true)
      .map((d) => {
        if (d.lat == null || d.lng == null) return { ...d, distanceM: undefined as number | undefined };
        const ref = (d.citySlug ? cityCenters.get(d.citySlug) : undefined) ?? activeCity.center;
        return { ...d, distanceM: Math.round(km(ref, { lat: d.lat, lng: d.lng }) * 1000) };
      });
    const copy = [...rows];
    if (sortBy === 'nearest') {
      copy.sort((a, b) => (a.distanceM ?? 999999) - (b.distanceM ?? 999999));
    } else if (sortBy === 'popular') {
      copy.sort((a, b) => ((b.reviews ?? 0) - (a.reviews ?? 0)) || ((b.rating ?? 0) - (a.rating ?? 0)));
    } else if (sortBy === 'affordable') {
      copy.sort((a, b) => (a.price?.amount ?? 999999) - (b.price?.amount ?? 999999));
    } else if (sortBy === 'topRated') {
      copy.sort((a, b) => ((b.rating ?? 0) - (a.rating ?? 0)) || ((b.reviews ?? 0) - (a.reviews ?? 0)));
    }
    return copy;
  }, [section, discover, cities, activeCity.center, cityFilter, discoverCat, openOnly, sortBy]);

  const fmtDist = (m: number) => (m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`);

  return (
    <Screen width="wide">
      {switcher}
      <H1>{t('exploreTitle')}</H1>
      <View style={[styles.tabs, { backgroundColor: colors.segmentBg }]} accessibilityRole="tablist">
        {(['food', 'events', 'clothing', 'music'] as const).map((s) => {
          const on = section === s;
          return (
            <Pressable
              key={s}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => {
                setSection(s);
                setDiscoverCat('all');
                if (s === 'clothing' || s === 'music') markActivity('exploredDiscoverExtra');
              }}
              style={({ pressed }) => [
                styles.tab,
                on && { backgroundColor: palette.royalBlue },
                !on && pressed && { opacity: 0.72 },
              ]}
            >
              <Text numberOfLines={1} style={[styles.tabText, { color: colors.textMuted, fontSize: 12.5 }, on && { color: '#FFFFFF', fontWeight: '700' }]}>
                {t(s === 'food' ? 'restaurants' : s)}
              </Text>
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
          <View style={styles.toolbar}>
            <DropdownSelect
              value={cityFilter}
              options={cityOptions}
              onChange={setCityFilter}
              icon="mapPin"
              title={t('allCities')}
              searchable
              searchPlaceholder={t('searchCityPh')}
              triggerStyle={{ flex: 1, minWidth: 100 }}
            />
            <DropdownSelect
              value={sortBy}
              options={sortOptions}
              onChange={setSortBy}
              icon="sliders"
              title={t('sortLabel')}
              triggerStyle={{ flex: 1, minWidth: 100 }}
            />
            <Pressable
              accessibilityRole="switch"
              accessibilityState={{ checked: openOnly }}
              accessibilityLabel={t('openNow')}
              onPress={() => setOpenOnly((v) => !v)}
              style={[
                styles.switchWrap,
                {
                  backgroundColor: isDark ? '#0D0D12' : colors.surface,
                  borderColor: openOnly ? (isDark ? palette.lime : palette.royalBlue) : colors.borderSubtle,
                },
              ]}
            >
              <Text style={[styles.switchLabel, { color: colors.text }]} numberOfLines={1}>{t('openNow')}</Text>
              <Switch
                value={openOnly}
                onValueChange={setOpenOnly}
                trackColor={{ false: colors.segmentBg, true: isDark ? palette.lime : palette.royalBlue }}
                thumbColor={openOnly && isDark ? '#17161B' : '#FFFFFF'}
                style={styles.switchControl}
              />
            </Pressable>
          </View>
          <View style={styles.filters}>
            {liveFeatures.places && <Chip label={t('liveResults')} on={live} onPress={() => setLive(!live)} />}
            {dietLabels.map((d) => (
              <Chip key={d.id} label={t(d.key)} on={diets.includes(d.id)} onPress={() => toggleDiet(d.id)} />
            ))}
          </View>
          {(catalogLoading || (live && !liveReady)) && <LoadingBlock />}
          {liveReady && !showLive && <Muted>{t('liveUnavailable')}</Muted>}
          {showLive && <Muted>Google Maps</Muted>}
          <Muted>{tf(mode === 'familiar' ? 'familiarCaption' : 'localCaption', { city: cityName })}</Muted>
          {list.length === 0 && (
            <EmptyState
              icon="food"
              message={t('noResults')}
              actionLabel={t('resetFilters')}
              onAction={() => {
                setCityFilter('all');
                setSortBy('recommended');
                setOpenOnly(false);
                setLive(false);
                clearDiets();
              }}
            />
          )}
          <Grid>{list.map((r) => {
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
                    {r.top && <TopRatedIcon label={t('topRated')} />}
                  </View>
                  <Muted>
                    {pick(r.kind, lang)}
                    {r.area && ` · ${r.area}`}
                    {r.distanceM !== undefined && r.distanceM > 0 && ` · ${fmtDist(r.distanceM)}`}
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
          })}</Grid>
        </>
      ) : section === 'events' ? (
        <>
        <View style={styles.toolbar}>
          <DropdownSelect
            value={cityFilter}
            options={cityOptions}
            onChange={setCityFilter}
            icon="mapPin"
            title={t('allCities')}
            searchable
            searchPlaceholder={t('searchCityPh')}
            triggerStyle={{ flex: 1, minWidth: 120 }}
          />
          <Chip label={t('tripDatesOnly')} on={tripOnly} onPress={() => setTripOnly(!tripOnly)} />
        </View>
        {shownEvents.length === 0 && (
          <EmptyState
            icon="calendar"
            message={t('noEvents')}
            actionLabel={t('resetFilters')}
            onAction={() => {
              setCityFilter('all');
              setTripOnly(false);
            }}
          />
        )}
        <Grid>{shownEvents.map((e) => {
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
        })}</Grid>
        </>
      ) : (
        <>
          <View style={styles.toolbar}>
            <DropdownSelect
              value={cityFilter}
              options={cityOptions}
              onChange={setCityFilter}
              icon="mapPin"
              title={t('allCities')}
              searchable
              searchPlaceholder={t('searchCityPh')}
              triggerStyle={{ flex: 1, minWidth: 100 }}
            />
            <DropdownSelect
              value={sortBy}
              options={sortOptions}
              onChange={setSortBy}
              icon="sliders"
              title={t('sortLabel')}
              triggerStyle={{ flex: 1, minWidth: 100 }}
            />
            <Pressable
              accessibilityRole="switch"
              accessibilityState={{ checked: openOnly }}
              accessibilityLabel={t('openNow')}
              onPress={() => setOpenOnly((v) => !v)}
              style={[
                styles.switchWrap,
                {
                  backgroundColor: isDark ? '#0D0D12' : colors.surface,
                  borderColor: openOnly ? (isDark ? palette.lime : palette.royalBlue) : colors.borderSubtle,
                },
              ]}
            >
              <Text style={[styles.switchLabel, { color: colors.text }]} numberOfLines={1}>{t('openNow')}</Text>
              <Switch
                value={openOnly}
                onValueChange={setOpenOnly}
                trackColor={{ false: colors.segmentBg, true: isDark ? palette.lime : palette.royalBlue }}
                thumbColor={openOnly && isDark ? '#17161B' : '#FFFFFF'}
                style={styles.switchControl}
              />
            </Pressable>
          </View>

          <View style={styles.filters}>
            {(section === 'clothing' ? CLOTHING_FILTERS : MUSIC_FILTERS).map((cat) => (
              <Chip
                key={cat.id}
                label={t(cat.key)}
                on={discoverCat === cat.id}
                onPress={() => setDiscoverCat((prev) => (prev === cat.id ? 'all' : cat.id))}
              />
            ))}
          </View>

          {catalogLoading && <LoadingBlock />}

          {shownDiscover.length === 0 && (
            <EmptyState
              icon={section === 'clothing' ? 'shirt' : 'music'}
              message={t('noResults')}
              actionLabel={t('resetFilters')}
              onAction={() => {
                setCityFilter('all');
                setSortBy('recommended');
                setOpenOnly(false);
                setDiscoverCat('all');
              }}
            />
          )}

          <Grid>{shownDiscover.map((item) => {
            const title = pick(item.title, lang);
            return (
              <Pressable key={item.id} accessibilityRole="link" accessibilityLabel={title} onPress={() => openSite(title, item.website)}>
                <Card style={{ flexDirection: 'row', gap: 14, padding: 14 }}>
                  {item.photo !== undefined ? (
                    <Image
                      source={item.photo}
                      placeholder={item.fallbackPhoto}
                      placeholderContentFit="cover"
                      transition={180}
                      style={[styles.thumb, { backgroundColor: colors.surfaceSubtle }]}
                      contentFit="cover"
                      accessibilityLabel={title}
                    />
                  ) : (
                    <View style={[styles.thumb, { backgroundColor: colors.surfaceSubtle }]}>
                      <Icon name={section === 'clothing' ? 'shirt' : 'music'} size={26} color={colors.textMuted} strokeWidth={1.6} />
                    </View>
                  )}
                  <View style={{ flex: 1, gap: 5 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <Text style={[styles.name, { color: colors.text }]}>{title}</Text>
                      {item.rating !== undefined && item.rating >= 4.7 && <TopRatedIcon label={t('topRated')} />}
                    </View>
                    <Muted>
                      {pick(item.subtitle, lang)}
                      {item.venue ? ` · ${item.venue}` : ''}
                      {item.area ? ` · ${item.area}` : ` · ${pick(item.cityName, lang)}`}
                      {item.distanceM !== undefined && item.distanceM > 0 ? ` · ${fmtDist(item.distanceM)}` : ''}
                      {item.rating !== undefined && (
                        <>
                          {' · '}
                          <Text style={{ fontWeight: '600', color: colors.text }}>★ {item.rating.toFixed(1).replace('.', ',')}</Text>
                          {item.reviews ? ` (${item.reviews})` : ''}
                        </>
                      )}
                    </Muted>
                    <Text style={[styles.about, { color: colors.textMuted }]} numberOfLines={2}>
                      {pick(item.about, lang)}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: 2 }}>
                      {item.price && <PricePill price={item.price} />}
                      {item.openNow && <Text style={[styles.open, { color: palette.tealStrong }]}>{t('open')}</Text>}
                      {item.website && (
                        <View style={styles.site}>
                          <Text style={[styles.open, { color: colors.link }]}>{t('openSite')}</Text>
                          <Icon name="external" size={12} color={colors.link} />
                        </View>
                      )}
                    </View>
                  </View>
                </Card>
              </Pressable>
            );
          })}</Grid>
        </>
      )}
      <RatesCredit />
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', borderRadius: 14, padding: 4, gap: 4 },
  tab: { flex: 1, height: 40, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  tabText: { fontSize: 14, fontWeight: '600' },
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  switchWrap: {
    height: 40,
    borderRadius: 11,
    borderWidth: 1,
    paddingLeft: 10,
    paddingRight: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  switchLabel: { fontSize: 12.5, fontWeight: '600' },
  switchControl: { transform: [{ scaleX: 0.82 }, { scaleY: 0.82 }] },
  filters: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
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

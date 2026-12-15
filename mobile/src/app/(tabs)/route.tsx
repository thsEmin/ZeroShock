import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { Text, TextInput } from '../../components/AppText';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DropdownSelect } from '../../components/DropdownSelect';
import { DraggableSheet, SIDE_PANEL_WIDTH, type Snap } from '../../components/DraggableSheet';
import { Icon } from '../../components/Icon';
import { RouteAiDrawer } from '../../components/RouteAiDrawer';
import { TripMap } from '../../components/TripMap';
import { EmptyState, PricePill, RatesCredit, PrimaryButton } from '../../components/ui';
import { tierOfPlace, type City } from '../../data/cities';
import { useCountryCatalog } from '../../lib/catalog';
import { useWide } from '../../lib/layout';
import type { Attraction, Tier } from '../../data/tokyo';
import { startParam, useFollowHere, useStartPoint } from '../../lib/location';
import { km, orderedStops, WALK_FROM_START_KM } from '../../lib/optimizer';
import { isPresetPicked, tripPresets, type TripPreset } from '../../lib/tripPresets';
import { useAppStore } from '../../state/useAppStore';
import { pick, useT, type StringKey } from '../../i18n';
import { useTheme } from '../../theme';

type Filter = 'all' | Attraction['category'];
type SheetTab = 'trips' | 'chosen' | 'all';
type TripFilter = 'all' | 'walk';
const presetText: Record<Exclude<TripPreset['kind'], 'walk'>, { title: StringKey; sub: StringKey }> = {
  classic: { title: 'tripClassic', sub: 'tripClassicSub' },
  culture: { title: 'tripCulture', sub: 'tripCultureSub' },
  relaxed: { title: 'tripRelaxed', sub: 'tripRelaxedSub' },
};
/** A walk between two places longer than this gets a warning in walking mode. */
const LONG_WALK_KM = 2.5;
/** Kilometres with one decimal and a decimal comma in az and ru. */
const kmText = (n: number, lang: string) => {
  const v = String(Math.round(n * 10) / 10);
  return lang === 'en' ? v : v.replace('.', ',');
};
const tiers: { id: Tier; label: StringKey }[] = [{ id: 1, label: 'tierMust' }, { id: 2, label: 'tierRec' }, { id: 3, label: 'tierMore' }];
const LONG_DAY_MINUTES = 10 * 60;
/** Minutes as hours with one decimal, using a decimal comma in az and ru (4,5). */
const hoursText = (mins: number, lang: string) => {
  const h = String(Math.round(mins / 6) / 10);
  return lang === 'en' ? h : h.replace('.', ',');
};

/** Places the map first shows: nearby must-sees plus the closest 60%, so day trips do not zoom the city out. */
const coreOf = (city: City) => {
  const near = [...city.attractions].sort((a, b) => km(city.center, a) - km(city.center, b));
  const count = Math.max(6, Math.round(near.length * 0.6));
  return near.filter((a, i) => i < count || (tierOfPlace(a) === 1 && km(city.center, a) < 12));
};
/** A first suggestion: the top places that are not a day trip away. */

export default function RoutePicker() {
  const { lang } = useT();
  const dest = useAppStore((s) => s.destIso2);
  const home = useAppStore((s) => s.homeIso2);
  const { cities } = useCountryCatalog(dest, home, lang);
  // Keyed by country + city count so DB cities hydrate cleanly when loaded.
  return <CountryRoute key={`${dest}:${cities.map((c) => c.slug).join(',')}`} cities={cities} />;
}

function CountryRoute({ cities }: { cities: City[] }) {
  const [cityIndex, setCityIndex] = useState(0);
  return <CityRoute key={cityIndex} city={cities[cityIndex]} cities={cities} onCity={setCityIndex} />;
}

function CityRoute({ city, cities, onCity }: { city: City; cities: City[]; onCity: (i: number) => void }) {
  const { t, tf, lang } = useT();
  const { colors, palette, shadow, tierColors, isDark } = useTheme();
  const attractions = city.attractions;
  const start = useStartPoint(city);
  const presets = useMemo(() => tripPresets(city, start), [city, start]);
  // Nothing is chosen when the map opens; places are added when the traveller decides.
  const [picked, setPicked] = useState<string[]>([]);
  // Walk every leg between places (no bus or metro); chosen with a walking trip or the switch in the Selected tab.
  const [walkOnly, setWalkOnly] = useState(false);
  const [tripFilter, setTripFilter] = useState<TripFilter>('all');
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [snap, setSnap] = useState<Snap>('half'); // how high the list over the map is
  const [areaH, setAreaH] = useState(0);
  const [headerH, setHeaderH] = useState(84);
  const [tab, setTab] = useState<SheetTab>(presets.length ? 'trips' : 'chosen');
  const [drawKey, setDrawKey] = useState(0);
  const routeGuideOpen = useAppStore((s) => s.routeGuideOpen);
  const setRouteGuideOpen = useAppStore((s) => s.setRouteGuideOpen);
  const core = useMemo(() => coreOf(city), [city]);

  useEffect(() => {
    return () => setRouteGuideOpen(false);
  }, [setRouteGuideOpen]);
  useFollowHere();

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const chosen = useMemo(() => picked.map((id) => attractions.find((a) => a.id === id)!).filter(Boolean), [picked, attractions]);
  // Visit order from the start point; it depends only on which places are chosen, not on tap order.
  const ordered = useMemo(() => orderedStops(chosen, city, { start, walk: walkOnly }), [chosen, city, start, walkOnly]);
  // On-foot distance and the longest walk, shown in walking mode.
  const walkStats = useMemo(() => {
    let total = 0, longest = 0;
    ordered.forEach((a, i) => {
      const d = km(i === 0 ? start : ordered[i - 1], a);
      if (i === 0 && d > WALK_FROM_START_KM) return; // transport takes you to the first place
      total += d;
      longest = Math.max(longest, d);
    });
    return { total, longest };
  }, [ordered, start]);
  const shownPresets = tripFilter === 'walk' ? presets.filter((p) => p.walk) : presets;
  const hasWalks = presets.some((p) => p.walk);
  const orderedIds = useMemo(() => ordered.map((a) => a.id), [ordered]);
  const effectiveSnap: Snap = routeGuideOpen ? 'peek' : snap;
  const mins = chosen.reduce((s, a) => s + a.mins, 0);
  const q = query.trim().toLocaleLowerCase();
  const matching = attractions.filter(
    (a) => (filter === 'all' || a.category === filter) && (!q || Object.values(a.name).some((n) => n.toLocaleLowerCase().includes(q)))
  );
  const visible = attractions.filter((a) => picked.includes(a.id) || matching.includes(a));
  const cityOptions = useMemo(
    () => cities.map((c, idx) => ({ value: String(idx), label: pick(c.name, lang) })),
    [cities, lang]
  );
  const topInset = 152;
  const half = Math.max(headerH, Math.round(Math.min(Math.max(areaH * 0.45, 320), areaH - 80)));
  const heights = { peek: headerH, half, full: Math.max(half, areaH) };
  const covered = effectiveSnap === 'peek' ? heights.peek : heights.half; // map height hidden behind the list
  // Desktop: the list is a panel beside the map, so none of the map is hidden behind it.
  const wide = useWide();
  const mapCovered = wide ? 0 : covered;
  // Tapping the open tab lowers the list; tapping a tab while it is down raises it.
  const pickTab = (id: SheetTab) => {
    if (snap === 'peek') setSnap('half');
    else if (tab === id) setSnap('peek');
    setTab(id);
  };
  const choosePreset = (p: TripPreset) => {
    // Tapping the trip that is already chosen cancels it and returns the map to how it opened (nothing chosen).
    if (isPresetPicked(p, picked, walkOnly)) {
      setPicked([]);
      setWalkOnly(false);
      return;
    }
    setPicked(p.stops.map((a) => a.id));
    setWalkOnly(p.walk);
    setFilter('all');
    setQuery('');
    setDrawKey((k) => k + 1); // redraw the route line for the new trip
  };
  const sheetTabs: [SheetTab, string, number][] = [
    ...(presets.length ? [['trips', t('tripsTab'), presets.length] as [SheetTab, string, number]] : []),
    ['chosen', t('chosenTab'), chosen.length],
    ['all', t('allPlaces'), matching.length],
  ];

  const tripFilters: { id: TripFilter; label: string }[] = [{ id: 'all', label: t('all') }, { id: 'walk', label: t('walkOnly') }];
  const filters: { id: Filter; label: string }[] = [
    { id: 'all', label: t('all') }, { id: 'landmark', label: t('landmarks') }, { id: 'temple', label: t('temples') }, { id: 'museum', label: t('museums') }, { id: 'park', label: t('parks') },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.mapBg }} edges={['top']}>
      <View style={{ flex: 1 }} onLayout={(e) => setAreaH(Math.round(e.nativeEvent.layout.height))}>
        <View style={wide ? styles.mapWide : StyleSheet.absoluteFill}>
        {areaH > 0 && <TripMap places={visible} picked={orderedIds} onToggle={toggle} topInset={topInset} bottomInset={wide ? 0 : heights.half} covered={mapCovered}
          center={city.center} fitPlaces={core} routeOrder={ordered} routeStart={start} animateRouteKey={drawKey} />}
        <View style={styles.top} pointerEvents="box-none">
          <View style={styles.searchRow}>
            <View style={[styles.search, shadow.card, { flex: 1, backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
              <Icon name="search" size={18} color={colors.textMuted} />
              <TextInput value={query} onChangeText={setQuery} placeholder={t('searchCity')} placeholderTextColor={colors.textMuted}
                accessibilityLabel={t('searchCity')} style={{ flex: 1, fontSize: 15, color: colors.text }} />
              {query.length > 0 && (
                <Pressable accessibilityRole="button" accessibilityLabel={t('cancel')} onPress={() => setQuery('')} hitSlop={8}>
                  <Icon name="close" size={16} color={colors.textMuted} />
                </Pressable>
              )}
            </View>
            {cities.length > 1 && (
              <DropdownSelect
                value={String(cities.indexOf(city))}
                options={cityOptions}
                onChange={(v) => onCity(Number(v))}
                icon="mapPin"
                title={t('allCities')}
                searchable
                searchPlaceholder={t('searchCityPh')}
                triggerStyle={{ width: 136, height: 48, borderRadius: 12 }}
              />
            )}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow} contentContainerStyle={{ gap: 8 }}>
            {filters.map((f) => (
              <Pressable key={f.id} accessibilityRole="button" accessibilityState={{ selected: filter === f.id }} onPress={() => setFilter(f.id)}
                style={({ pressed }) => [
                  styles.chip,
                  !isDark && shadow.card,
                  { backgroundColor: colors.surface, borderWidth: isDark ? 1 : 0, borderColor: colors.borderSubtle },
                  filter === f.id && { backgroundColor: palette.lime, borderWidth: 0 },
                  pressed && { opacity: 0.8 },
                ]}>
                <Text style={[styles.chipText, { color: colors.text }, filter === f.id && { color: '#17161B', fontWeight: '700' }]}>{f.label}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
        {areaH > 0 && <View style={[styles.legend, { bottom: mapCovered + 8, backgroundColor: colors.mapOverlay, borderColor: colors.borderSubtle }]} pointerEvents="none">
          {tiers.map((x) => (
            <View key={x.id} style={styles.legendItem}><TierDot tier={x.id} /><Text style={[styles.legendText, { color: colors.text }]}>{t(x.label)}</Text></View>
          ))}
        </View>}
        </View>
        {areaH > 0 && <DraggableSheet side={wide} snap={effectiveSnap} onSnap={setSnap} heights={heights} handleLabel={t('placeList')} onHeaderHeight={setHeaderH} listKey={tab}
          header={<>
            <View style={styles.tabs}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ gap: 8 }}>
              {sheetTabs.map(([id, label, n]) => (
                <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: tab === id }} onPress={() => pickTab(id)}
                  style={({ pressed }) => [
                    styles.tab,
                    { backgroundColor: colors.surfaceSubtle },
                    tab === id && { backgroundColor: palette.royalBlue },
                    pressed && { opacity: 0.8 },
                  ]}>
                  <Text style={[styles.chipText, { color: colors.textMuted }, tab === id && { color: '#FFFFFF' }]}>{label} · {n}</Text>
                </Pressable>
              ))}
              </ScrollView>
              <Text style={[styles.muted, styles.hours, { color: colors.textMuted }]} numberOfLines={2}>≈{hoursText(mins, lang)} {t('hoursVisit')}</Text>
            </View>
            {mins > LONG_DAY_MINUTES && <Text style={[styles.warn, { color: palette.coralStrong }]}>{t('longDay')}</Text>}
          </>}
          footer={<>
            <PrimaryButton
              label={chosen.length < 2 ? t('pickTwo') : t('optimize')}
              icon="route"
              disabled={chosen.length < 2}
              onPress={() => router.navigate({ pathname: '/route-result', params: { ids: picked.join(','), from: startParam(start), ...(walkOnly ? { walk: '1' } : {}) } })}
            />
            <RatesCredit />
          </>}>
          {tab === 'trips' && (
            <View style={{ gap: 10, paddingTop: 6, paddingBottom: 4 }}>
              <Text style={[styles.muted, { color: colors.textMuted }]}>{t('tripHint')}</Text>
              {hasWalks && (
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {tripFilters.map((f) => (
                    <Pressable key={f.id} accessibilityRole="button" accessibilityState={{ selected: tripFilter === f.id }} onPress={() => setTripFilter(f.id)}
                      style={({ pressed }) => [
                        styles.miniChip,
                        { borderColor: colors.borderSubtle },
                        tripFilter === f.id && { backgroundColor: palette.lime, borderColor: palette.lime },
                        pressed && { opacity: 0.8 },
                      ]}>
                      {f.id === 'walk' && <Icon name="walk" size={15} color={tripFilter === f.id ? '#17161B' : colors.text} strokeWidth={1.8} />}
                      <Text style={[styles.chipText, { color: tripFilter === f.id ? '#17161B' : colors.text }]}>{f.label}</Text>
                    </Pressable>
                  ))}
                </View>
              )}
              {shownPresets.map((p) => (
                <PresetCard key={p.key} preset={p} on={isPresetPicked(p, picked, walkOnly)} onPress={() => choosePreset(p)} />
              ))}
            </View>
          )}
          {tab === 'chosen' && chosen.length === 0 && (
            <EmptyState
              card={false}
              icon="route"
              message={t('pickTwo')}
              actionLabel={t('allPlaces')}
              onAction={() => setTab('all')}
            />
          )}
          {tab === 'chosen' && (
            <Pressable accessibilityRole="switch" accessibilityState={{ checked: walkOnly }} aria-checked={walkOnly} accessibilityLabel={t('walkOnly')} onPress={() => setWalkOnly((v) => !v)}
              style={[styles.walkRow, { borderColor: walkOnly ? palette.royalBlue : colors.borderSubtle }]}>
              <Icon name="walk" size={18} color={colors.text} strokeWidth={1.8} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.itemName, { color: colors.text }]}>{t('walkOnly')}</Text>
                <Text style={[styles.muted, { color: colors.textMuted }]}>
                  {walkOnly && chosen.length > 0 ? tf('walkTotal', { km: kmText(walkStats.total, lang) }) : t('walkOnlySub')}
                </Text>
              </View>
              <Switch
                value={walkOnly}
                onValueChange={setWalkOnly}
                trackColor={{ false: colors.segmentBg, true: isDark ? palette.lime : palette.royalBlue }}
                thumbColor={walkOnly && isDark ? '#17161B' : '#FFFFFF'}
              />
            </Pressable>
          )}
          {tab === 'chosen' && walkOnly && walkStats.longest > LONG_WALK_KM && (
            <Text style={[styles.warn, { color: palette.coralStrong, paddingTop: 6 }]}>{tf('walkLongWarn', { km: kmText(walkStats.longest, lang) })}</Text>
          )}
          {tab === 'chosen' && chosen.length > 0 && (
            <View style={[styles.item, { borderBottomColor: colors.borderSubtle }]}>
              <View style={[styles.startDot, { borderColor: colors.text }]} />
              <Text style={[styles.itemName, { color: colors.text, flex: 1 }]}>{start.id === 'here' ? t('startHere') : tf('hotel', { city: pick(city.name, lang) })}</Text>
            </View>
          )}
          {tab === 'chosen' && ordered.map((a, i) => <PlaceRow key={a.id} place={a} on num={i + 1} onPress={() => toggle(a.id)} />)}
          {tab === 'all' && matching.length === 0 && (
            <EmptyState
              card={false}
              icon="mapPin"
              message={t('noResults')}
              actionLabel={t('resetFilters')}
              onAction={() => { setQuery(''); setFilter('all'); }}
            />
          )}
          {tab === 'all' && tiers.map((x) => {
            const group = matching.filter((a) => tierOfPlace(a) === x.id);
            if (!group.length) return null;
            return (
              <View key={x.id}>
                <Text accessibilityRole="header" style={[styles.groupTitle, { color: tierColors[x.id] }]}>{t(x.label)} · {group.length}</Text>
                {group.map((a) => <PlaceRow key={a.id} place={a} on={picked.includes(a.id)} onPress={() => toggle(a.id)} />)}
              </View>
            );
          })}
        </DraggableSheet>}
        <RouteAiDrawer
          visible={routeGuideOpen}
          city={city}
          picked={picked}
          onChangePicked={setPicked}
          onReplayDraw={() => setDrawKey((k) => k + 1)}
          onClose={() => setRouteGuideOpen(false)}
        />
      </View>
    </SafeAreaView>
  );
}

function TierDot({ tier }: { tier: Tier }) {
  const { tierColors } = useTheme();
  return <View style={[styles.tierDot, { backgroundColor: tierColors[tier] }]}>{tier === 1 && <Text style={styles.tierStar}>★</Text>}</View>;
}

function PresetCard({ preset, on, onPress }: { preset: TripPreset; on: boolean; onPress: () => void }) {
  const { t, tf, lang } = useT();
  const { colors, palette } = useTheme();
  const hours = hoursText(preset.minutes, lang);
  const title = preset.kind === 'walk' ? tf('tripWalkTitle', { place: preset.area ? pick(preset.area, lang) : '' }) : t(presetText[preset.kind].title);
  const sub = preset.kind === 'walk' ? t('tripWalkSub') : t(presetText[preset.kind].sub);
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={title} onPress={onPress}
      style={({ pressed }) => [
        styles.preset,
        { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
        on && { borderColor: palette.royalBlue, borderWidth: 2 },
        pressed && { opacity: 0.85 },
      ]}>
      <View style={styles.presetHead}>
        <View style={{ flex: 1, gap: 1 }}>
          {preset.walk && (
            <View style={[styles.walkBadge, { backgroundColor: palette.lime }]}>
              <Icon name="walk" size={13} color="#17161B" strokeWidth={2} />
              <Text style={styles.walkBadgeText}>{t('walkBadge')}</Text>
            </View>
          )}
          <Text style={[styles.presetTitle, { color: colors.text }]}>{title}</Text>
          <Text style={[styles.presetSub, { color: colors.textMuted }]} numberOfLines={1}>{sub}</Text>
        </View>
        <View style={[styles.radio, { borderColor: colors.borderSubtle }, on && { backgroundColor: palette.royalBlue, borderColor: palette.royalBlue }]}>
          {on && <Icon name="check" size={14} color="#FFFFFF" strokeWidth={2.5} />}
        </View>
      </View>
      <View style={styles.presetMeta}>
        <Text style={[styles.metaText, { color: colors.text }]}>{tf('tripStops', { n: preset.stops.length })}</Text>
        <Text style={[styles.metaText, { color: colors.textMuted }]}>·</Text>
        <Text style={[styles.metaText, { color: colors.text }]}>{tf('tripHours', { h: hours })}</Text>
        {preset.walk && <>
          <Text style={[styles.metaText, { color: colors.textMuted }]}>·</Text>
          <Text style={[styles.metaText, { color: colors.text }]}>{tf('walkKm', { km: kmText(preset.walkKm, lang) })}</Text>
        </>}
        <View style={{ flex: 1 }} />
        <PricePill price={{ amount: preset.entry, currency: preset.currency, approx: preset.entry > 0 }} />
      </View>
      <View style={styles.presetStops}>
        {preset.stops.map((a, i) => (
          <View key={a.id} style={styles.presetStop}>
            <View style={[styles.stopNum, { backgroundColor: on ? palette.royalBlue : colors.surfaceSubtle }]}>
              <Text style={[styles.stopNumText, { color: on ? '#FFFFFF' : colors.textMuted }]}>{i + 1}</Text>
            </View>
            <Text style={[styles.stopName, { color: colors.text }]} numberOfLines={1}>{pick(a.short, lang)}</Text>
          </View>
        ))}
      </View>
    </Pressable>
  );
}

function PlaceRow({ place, on, num, onPress }: { place: Attraction; on: boolean; num?: number; onPress: () => void }) {
  const { t, lang } = useT();
  const { colors, palette } = useTheme();
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={pick(place.name, lang)} onPress={onPress}
      style={[styles.item, { borderBottomColor: colors.borderSubtle }]}>
      {num ? (
        <View style={[styles.stopNum, { backgroundColor: palette.royalBlue }]}><Text style={[styles.stopNumText, { color: '#FFFFFF' }]}>{num}</Text></View>
      ) : <TierDot tier={tierOfPlace(place)} />}
      <View style={{ flex: 1 }}>
        <Text style={[styles.itemName, { color: colors.text }]}>{pick(place.name, lang)}</Text>
        <Text style={[styles.muted, { color: colors.textMuted }]}>{place.mins} {t('min')}</Text>
      </View>
      <PricePill price={place.price} />
      <View style={[styles.check, { borderColor: colors.borderSubtle }, on && { backgroundColor: palette.royalBlue, borderColor: palette.royalBlue }]}>
        {on ? <Icon name="check" size={14} color="#FFFFFF" strokeWidth={2.5} /> : <Text style={[styles.plus, { color: colors.textMuted }]}>+</Text>}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', left: 16, right: 16, top: 8, gap: 10 },
  mapWide: { position: 'absolute', top: 0, left: 0, bottom: 0, right: SIDE_PANEL_WIDTH },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  search: { height: 48, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 },
  chip: { height: 38, paddingHorizontal: 14, borderRadius: 11, justifyContent: 'center' },
  chipText: { fontSize: 13.5, fontWeight: '600' },
  chipRow: { flexGrow: 0 },
  legend: { position: 'absolute', left: 12, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 10, paddingVertical: 6, flexDirection: 'row', flexWrap: 'wrap', gap: 10, maxWidth: '94%' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendText: { fontSize: 11.5, fontWeight: '600' },
  tierDot: { width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  tierStar: { color: '#fff', fontSize: 9, lineHeight: 12 },
  hours: { flex: 1, textAlign: 'right' },
  tabs: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tab: { height: 36, paddingHorizontal: 14, borderRadius: 18, justifyContent: 'center' },
  groupTitle: { fontSize: 13, fontWeight: '800', paddingTop: 8, paddingBottom: 2 },
  check: { width: 28, height: 28, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  plus: { fontSize: 15, lineHeight: 18, fontWeight: '700' },
  warn: { fontSize: 12.5, fontWeight: '600' },
  muted: { fontSize: 13 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  itemName: { fontSize: 14, fontWeight: '600' },
  preset: { borderRadius: 12, borderWidth: 1, padding: 10, gap: 6 },
  presetHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  presetTitle: { fontSize: 14, fontWeight: '700' },
  presetSub: { fontSize: 12 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  presetMeta: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { fontSize: 12, fontWeight: '600' },
  presetStops: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 2, rowGap: 3 },
  presetStop: { flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: '100%' },
  stopNum: { width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  stopNumText: { fontSize: 9.5, fontWeight: '700' },
  startDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 3 },
  miniChip: { height: 32, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 5 },
  walkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, marginTop: 6 },
  walkBadge: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 9, paddingHorizontal: 7, paddingVertical: 1, marginBottom: 2 },
  walkBadgeText: { fontSize: 11.5, fontWeight: '700', color: '#17161B' },
  stopName: { fontSize: 12, flexShrink: 1, marginRight: 5 },
});

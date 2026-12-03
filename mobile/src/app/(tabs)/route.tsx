import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../../components/AppText';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DropdownSelect } from '../../components/DropdownSelect';
import { DraggableSheet, type Snap } from '../../components/DraggableSheet';
import { Icon } from '../../components/Icon';
import { RouteAiDrawer } from '../../components/RouteAiDrawer';
import { TripMap } from '../../components/TripMap';
import { EmptyState, PricePill, RatesCredit, PrimaryButton } from '../../components/ui';
import { tierOfPlace, type City } from '../../data/cities';
import { useCountryCatalog } from '../../lib/catalog';
import type { Attraction, Tier } from '../../data/tokyo';
import { km, orderedStops } from '../../lib/optimizer';
import { useAppStore } from '../../state/useAppStore';
import { pick, useT, type StringKey } from '../../i18n';
import { useTheme } from '../../theme';

type Filter = 'all' | Attraction['category'];
const tiers: { id: Tier; label: StringKey }[] = [{ id: 1, label: 'tierMust' }, { id: 2, label: 'tierRec' }, { id: 3, label: 'tierMore' }];
const LONG_DAY_MINUTES = 10 * 60;

/** Places the map first shows: nearby must-sees plus the closest 60%, so day trips do not zoom the city out. */
const coreOf = (city: City) => {
  const near = [...city.attractions].sort((a, b) => km(city.center, a) - km(city.center, b));
  const count = Math.max(6, Math.round(near.length * 0.6));
  return near.filter((a, i) => i < count || (tierOfPlace(a) === 1 && km(city.center, a) < 12));
};
/** A first suggestion: the top places that are not a day trip away. */
const startPicks = (city: City) => city.attractions.filter((a) => km(city.center, a) < 12).slice(0, 4).map((a) => a.id);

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
  const { t, lang } = useT();
  const { colors, palette, shadow, tierColors, isDark } = useTheme();
  const attractions = city.attractions;
  const [picked, setPicked] = useState<string[]>(() => startPicks(city));
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [snap, setSnap] = useState<Snap>('half'); // how high the list over the map is
  const [areaH, setAreaH] = useState(0);
  const [headerH, setHeaderH] = useState(84);
  const [tab, setTab] = useState<'chosen' | 'all'>('chosen');
  const [drawKey, setDrawKey] = useState(0);
  const routeGuideOpen = useAppStore((s) => s.routeGuideOpen);
  const setRouteGuideOpen = useAppStore((s) => s.setRouteGuideOpen);
  const core = useMemo(() => coreOf(city), [city]);

  useEffect(() => {
    return () => setRouteGuideOpen(false);
  }, [setRouteGuideOpen]);

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const chosen = useMemo(() => picked.map((id) => attractions.find((a) => a.id === id)!).filter(Boolean), [picked, attractions]);
  const ordered = useMemo(() => (chosen.length >= 2 ? orderedStops(chosen, city) : chosen), [chosen, city]);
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
  // Tapping the open tab lowers the list; tapping a tab while it is down raises it.
  const pickTab = (id: 'chosen' | 'all') => {
    if (snap === 'peek') setSnap('half');
    else if (tab === id) setSnap('peek');
    setTab(id);
  };

  const filters: { id: Filter; label: string }[] = [
    { id: 'all', label: t('all') }, { id: 'landmark', label: t('landmarks') }, { id: 'temple', label: t('temples') }, { id: 'museum', label: t('museums') }, { id: 'park', label: t('parks') },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.mapBg }} edges={['top']}>
      <View style={{ flex: 1 }} onLayout={(e) => setAreaH(Math.round(e.nativeEvent.layout.height))}>
        {areaH > 0 && <TripMap places={visible} picked={picked} onToggle={toggle} topInset={topInset} bottomInset={heights.half} covered={covered}
          center={city.center} fitPlaces={core} routeOrder={ordered} animateRouteKey={drawKey} />}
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
        {areaH > 0 && <View style={[styles.legend, { bottom: covered + 8, backgroundColor: colors.mapOverlay, borderColor: colors.borderSubtle }]} pointerEvents="none">
          {tiers.map((x) => (
            <View key={x.id} style={styles.legendItem}><TierDot tier={x.id} /><Text style={[styles.legendText, { color: colors.text }]}>{t(x.label)}</Text></View>
          ))}
        </View>}
        {areaH > 0 && <DraggableSheet snap={effectiveSnap} onSnap={setSnap} heights={heights} handleLabel={t('placeList')} onHeaderHeight={setHeaderH} listKey={tab}
          header={<>
            <View style={styles.tabs}>
              {([['chosen', t('chosenTab'), chosen.length], ['all', t('allPlaces'), matching.length]] as const).map(([id, label, n]) => (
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
              <Text style={[styles.muted, styles.hours, { color: colors.textMuted }]} numberOfLines={2}>≈{Math.round(mins / 6) / 10} {t('hoursVisit')}</Text>
            </View>
            {mins > LONG_DAY_MINUTES && <Text style={[styles.warn, { color: palette.coralStrong }]}>{t('longDay')}</Text>}
          </>}
          footer={<>
            <PrimaryButton
              label={chosen.length < 2 ? t('pickTwo') : t('optimize')}
              icon="route"
              disabled={chosen.length < 2}
              onPress={() => router.navigate({ pathname: '/route-result', params: { ids: picked.join(',') } })}
            />
            <RatesCredit />
          </>}>
          {tab === 'chosen' && chosen.length === 0 && (
            <EmptyState
              card={false}
              icon="route"
              message={t('pickTwo')}
              actionLabel={t('allPlaces')}
              onAction={() => setTab('all')}
            />
          )}
          {tab === 'chosen' && chosen.map((a) => <PlaceRow key={a.id} place={a} on onPress={() => toggle(a.id)} />)}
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

function PlaceRow({ place, on, onPress }: { place: Attraction; on: boolean; onPress: () => void }) {
  const { t, lang } = useT();
  const { colors, palette } = useTheme();
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={pick(place.name, lang)} onPress={onPress}
      style={[styles.item, { borderBottomColor: colors.borderSubtle }]}>
      <TierDot tier={tierOfPlace(place)} />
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
});

import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { confirmOpenUrl } from '../../lib/confirm';
import { useLocalSearchParams } from 'expo-router';
import { Icon } from '../../components/Icon';
import { Badge, Card, Chip, H1, Muted, PricePill, Screen, Segmented } from '../../components/ui';
import { events, overlapsTrip, restaurants, type Diet } from '../../data/tokyo';
import { pick, useT, type StringKey } from '../../i18n';
import { useAppStore } from '../../state/useAppStore';
import { colors, palette } from '../../theme';

const dietLabels: { id: Diet; key: StringKey }[] = [
  { id: 'halal', key: 'halal' },
  { id: 'vegetarian', key: 'vegetarian' },
  { id: 'vegan', key: 'vegan' },
  { id: 'gluten_free', key: 'glutenFree' },
];

export default function Explore() {
  const { t, lang } = useT();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [section, setSection] = useState<'food' | 'events'>(params.tab === 'events' ? 'events' : 'food');
  const [mode, setMode] = useState<'familiar' | 'local'>('familiar');
  const [openOnly, setOpenOnly] = useState(true);
  const [near, setNear] = useState(false);
  const diets = useAppStore((s) => s.diets);
  const toggleDiet = useAppStore((s) => s.toggleDiet);
  const saved = useAppStore((s) => s.saved);
  const toggleSaved = useAppStore((s) => s.toggleSaved);
  const trip = useAppStore((s) => s.trip);
  const [tripOnly, setTripOnly] = useState(true);
  const shownEvents = events.filter((e) => !tripOnly || overlapsTrip(e, trip));

  // Follow the ?tab= link when it changes (e.g. Home → "Festivals"), adjusting state during render.
  const [lastTabParam, setLastTabParam] = useState(params.tab);
  if (params.tab !== lastTabParam) {
    setLastTabParam(params.tab);
    setSection(params.tab === 'events' ? 'events' : 'food');
  }

  const list = useMemo(
    () =>
      restaurants
        .filter((r) => r.mode === mode)
        .filter((r) => !openOnly || r.openNow)
        .filter((r) => !near || r.distanceM <= 1000)
        .filter((r) => diets.every((d) => r.diets.includes(d))),
    [mode, openOnly, near, diets]
  );

  const fmtDist = (m: number) => (m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`);

  return (
    <Screen>
      <H1>{t('exploreTitle')}</H1>
      <View style={styles.tabs} accessibilityRole="tablist">
        {(['food', 'events'] as const).map((s) => (
          <Pressable key={s} accessibilityRole="tab" accessibilityState={{ selected: section === s }} onPress={() => setSection(s)}
            style={[styles.tab, section === s && { borderBottomColor: palette.oceanTeal }]}>
            <Text style={[styles.tabText, section === s && { color: colors.text, fontWeight: '700' }]}>{t(s)}</Text>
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
            <Chip label={t('openNow')} on={openOnly} onPress={() => setOpenOnly(!openOnly)} />
            <Chip label={t('within1km')} on={near} onPress={() => setNear(!near)} />
            {dietLabels.map((d) => (
              <Chip key={d.id} label={t(d.key)} on={diets.includes(d.id)} onPress={() => toggleDiet(d.id)} />
            ))}
          </View>
          <Muted>{mode === 'familiar' ? t('familiarCaption') : t('localCaption')}</Muted>
          {list.length === 0 && <Card><Muted>{t('noResults')}</Muted></Card>}
          {list.map((r) => {
            const isSaved = saved.restaurants.includes(r.id);
            return (
              <Card key={r.id} style={{ flexDirection: 'row', gap: 12, padding: 12 }}>
                <View style={styles.thumb}><Icon name="food" size={28} color={palette.tealStrong} strokeWidth={1.6} /></View>
                <View style={{ flex: 1, gap: 5 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <Text style={styles.name}>{r.name}</Text>
                    {r.top && <Badge label={t('topRated')} bg={palette.warmCoral} fg={palette.midnightNavy} />}
                  </View>
                  <Muted>{pick(r.kind, lang)} · {fmtDist(r.distanceM)} · <Text style={{ fontWeight: '600', color: colors.text }}>★ {r.rating.toFixed(1).replace('.', ',')}</Text> ({r.reviews})</Muted>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <PricePill price={r.price} />
                    {r.openNow && <Text style={styles.open}>{t('open')}</Text>}
                  </View>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel={isSaved ? t('saved') : t('save')} accessibilityState={{ selected: isSaved }}
                  onPress={() => toggleSaved('restaurants', r.id)} style={styles.save}>
                  <Icon name="bookmark" size={20} color={isSaved ? palette.tealStrong : colors.textMuted} fill={isSaved ? palette.pricePillBg : 'none'} />
                </Pressable>
              </Card>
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
            <Card key={e.id}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Badge label={pick(e.date, lang)} bg={palette.coralStrong} fg="#fff" />
                <Pressable accessibilityRole="button" accessibilityLabel={isSaved ? t('saved') : t('save')} onPress={() => toggleSaved('events', e.id)} style={styles.save}>
                  <Icon name="bookmark" size={20} color={isSaved ? palette.tealStrong : colors.textMuted} fill={isSaved ? palette.pricePillBg : 'none'} />
                </Pressable>
              </View>
              <Text style={styles.name}>{pick(e.title, lang)}</Text>
              <Muted>{pick(e.category, lang)}</Muted>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <PricePill price={e.price} />
                {e.ticketUrl && (
                  <Pressable accessibilityRole="link"
                    onPress={() => confirmOpenUrl(e.ticketUrl!, t('leaveTitle'), t('leaveBody'), t('cancel'), t('continueBtn'))}
                    style={styles.ticket}>
                    <Text style={styles.ticketText}>{t('buyTicket')}</Text>
                    <Icon name="external" size={14} color="#fff" strokeWidth={2.4} />
                  </Pressable>
                )}
              </View>
            </Card>
          );
        })}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 24, borderBottomWidth: 1, borderBottomColor: colors.border },
  tab: { height: 40, justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: 'transparent' },
  tabText: { fontSize: 15, fontWeight: '500', color: colors.textMuted },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  thumb: { width: 72, height: 72, borderRadius: 12, backgroundColor: palette.tealTint, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 15, fontWeight: '700', color: colors.text },
  open: { fontSize: 12, fontWeight: '600', color: palette.tealStrong },
  save: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  ticket: { height: 40, paddingHorizontal: 14, borderRadius: 10, backgroundColor: palette.coralStrong, flexDirection: 'row', alignItems: 'center', gap: 6 },
  ticketText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});

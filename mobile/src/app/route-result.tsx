import { useMemo } from 'react';
import { useToggleSaved } from '../lib/saved';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../components/AppText';
import { router, useLocalSearchParams } from 'expo-router';
import { Icon } from '../components/Icon';
import { Card, EmptyState, Muted, PricePill, RatesCredit, PrimaryButton, Screen } from '../components/ui';
import { useRouteCatalogLookup } from '../lib/catalog';
import { usePlan } from '../lib/live';
import { startParam, useFixedStart } from '../lib/location';
import { pick, useT } from '../i18n';
import { useAppStore } from '../state/useAppStore';
import { useTheme } from '../theme';

export default function RouteResult() {
  const { t, tf, lang } = useT();
  const { colors, palette } = useTheme();
  const { ids, walk, from } = useLocalSearchParams<{ ids?: string; walk?: string; from?: string }>();
  const walkOnly = walk === '1';
  const toggleSaved = useToggleSaved();
  const savedRoutes = useAppStore((s) => s.saved.routes);

  const idList = useMemo(() => (ids ?? '').split(',').filter(Boolean), [ids]);
  const { selected, city } = useRouteCatalogLookup(idList);
  // The start the route was built from; it does not move while this screen is open.
  const start = useFixedStart(city, from);
  const plan = usePlan(selected, city, start, walkOnly);
  const routeId = selected.map((a) => a.id).sort().join('+');
  const isSaved = savedRoutes.includes(routeId);

  // Opened without ids (or with ids that no longer exist): don't show an empty day or let it be saved.
  if (!selected.length) {
    return (
      <Screen>
        <EmptyState icon="route" message={t('pickTwo')} actionLabel={t('tabRoute')} onAction={() => router.navigate('/route')} />
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('back')} onPress={() => (router.canGoBack() ? router.back() : router.navigate('/route'))} style={styles.iconBtn}>
          <Icon name="chevronLeft" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>{t('day1')}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={isSaved ? t('saved') : t('save')} onPress={() => toggleSaved('routes', routeId)} style={styles.iconBtn}>
          <Icon name="bookmark" size={20} color={isSaved ? palette.tealStrong : colors.text} fill={isSaved ? palette.pricePillBg : 'none'} />
        </Pressable>
      </View>

      <View style={[styles.summary, { backgroundColor: palette.royalBlue }]}>
        <View style={styles.summaryOrb1} pointerEvents="none" />
        <View style={styles.summaryOrb2} pointerEvents="none" />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flexShrink: 1 }}>
            <Text style={[styles.summaryTitle, { color: '#FFFFFF' }]}>{t('optimalOrder')}</Text>
            {walkOnly && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Icon name="walk" size={14} color="#FFFFFF" strokeWidth={1.8} />
                <Text style={{ color: '#DAD9FB', fontSize: 12.5, fontWeight: '600' }}>{tf('walkKm', { km: lang === 'en' ? String(Math.round(plan.walkKm * 10) / 10) : String(Math.round(plan.walkKm * 10) / 10).replace('.', ',') })}</Text>
              </View>
            )}
          </View>
          {plan.savedMinutes > 0 && (
            <View style={[styles.savedPill, { backgroundColor: palette.lime }]}>
              <Text style={[styles.savedText, { color: '#17161B' }]}>{plan.savedMinutes} {t('savedMin')}</Text>
            </View>
          )}
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={styles.stat}><Text style={[styles.statLabel, { color: '#DAD9FB' }]}>{t('duration')}</Text><Text style={[styles.statValue, { color: '#FFFFFF' }]}>09:00–{plan.end}</Text></View>
          <View style={styles.stat}><Text style={[styles.statLabel, { color: '#DAD9FB' }]}>{t('transport')}</Text><PricePill price={{ amount: plan.transport, currency: plan.currency, approx: true }} /></View>
          <View style={styles.stat}><Text style={[styles.statLabel, { color: '#DAD9FB' }]}>{t('totalCost')}</Text><PricePill price={{ amount: plan.transport + plan.entry, currency: plan.currency, approx: true }} /></View>
        </View>
      </View>

      <Card>
        <View style={styles.stopRow}>
          <View style={[styles.hotelDot, { borderColor: colors.text }]} />
          <Text style={[styles.stopName, { fontSize: 14, color: colors.text }]}>{start.id === 'here' ? t('startHere') : tf('hotel', { city: pick(city.name, lang) })}</Text>
          <Muted>09:00</Muted>
        </View>
        {plan.stops.map((s, i) => (
          <View key={s.attraction.id}>
            <View style={styles.legRow}>
              <View style={styles.lineCol}><View style={[styles.line, { backgroundColor: palette.lavender }]} /></View>
              <View style={styles.legInfo}>
                {s.leg.mode === 'walk' ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Icon name="walk" size={16} color={colors.text} strokeWidth={1.7} />
                    <Text style={[styles.legText, { color: colors.text }]}>{t('walk')}</Text>
                  </View>
                ) : (
                  <>
                    <View style={[styles.lineBadge, { backgroundColor: s.leg.lineColor ?? '#CBD5E1' }]}><Text style={styles.lineBadgeText}>{s.leg.line === 'Bus' ? t('bus') : s.leg.line}</Text></View>
                    {s.leg.detail && <Muted>{pick(s.leg.detail, lang)}</Muted>}
                  </>
                )}
                <Muted>· {s.leg.minutes} {t('min')}</Muted>
                {s.leg.fare && <View style={{ marginLeft: 'auto' }}><PricePill price={s.leg.fare} /></View>}
              </View>
            </View>
            <View style={styles.stopRow}>
              <View style={[styles.num, { backgroundColor: i === 0 ? palette.lime : palette.lavender }]}>
                <Text style={[styles.numText, { color: i === 0 ? '#17161B' : palette.lavenderInk }]}>{i + 1}</Text>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[styles.stopName, { color: colors.text }]}>{pick(s.attraction.name, lang)}</Text>
                <Text style={[styles.time, { color: colors.textMuted }, i === 0 && { color: palette.royalBlue, fontWeight: '700' }]}>
                  {i === 0 ? `${t('next')} · ` : ''}{s.arrive}–{s.leave} · {s.attraction.mins} {t('min')}
                </Text>
              </View>
              <PricePill price={s.attraction.price} />
            </View>
          </View>
        ))}
      </Card>

      <PrimaryButton label={t('startRoute')} icon="play" onPress={() => router.navigate({ pathname: '/navigate', params: { ids: plan.stops.map((s) => s.attraction.id).join(','), from: startParam(start), ...(walkOnly ? { walk: '1' } : {}) } })} />
      <RatesCredit />
    </Screen>
  );
}

const styles = StyleSheet.create({
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '700' },
  summary: { borderRadius: 22, padding: 18, gap: 12, overflow: 'hidden', position: 'relative' },
  summaryOrb1: { position: 'absolute', right: -30, bottom: -36, width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255,255,255,0.12)' },
  summaryOrb2: { position: 'absolute', right: 56, top: -32, width: 88, height: 88, borderRadius: 44, backgroundColor: 'rgba(255,255,255,0.08)' },
  summaryTitle: { fontSize: 20, fontWeight: '700' },
  savedPill: { borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5 },
  savedText: { fontWeight: '700', fontSize: 13 },
  stat: { flex: 1, gap: 4 },
  statLabel: { fontSize: 12 },
  statValue: { fontSize: 15, fontWeight: '700' },
  stopRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  hotelDot: { width: 28, height: 28, borderRadius: 14, borderWidth: 2 },
  legRow: { flexDirection: 'row', gap: 12 },
  lineCol: { width: 28, alignItems: 'center' },
  line: { width: 4, flex: 1, borderRadius: 2 },
  legInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, paddingVertical: 8 },
  legText: { fontSize: 12.5, fontWeight: '600' },
  lineBadge: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3 },
  lineBadgeText: { fontSize: 12, fontWeight: '800', color: '#000000' },
  num: { width: 28, height: 28, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  numText: { fontSize: 13, fontWeight: '800' },
  stopName: { fontSize: 15, fontWeight: '700', flexShrink: 1 },
  time: { fontSize: 12.5 },
});

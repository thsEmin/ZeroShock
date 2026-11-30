import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../components/AppText';
import { router, useLocalSearchParams } from 'expo-router';
import { Icon } from '../components/Icon';
import { Card, Muted, PricePill, RatesCredit, PrimaryButton, Screen } from '../components/ui';
import { allAttractions, cityForAttraction } from '../data/cities';
import { usePlan } from '../lib/live';
import { pick, useT } from '../i18n';
import { useAppStore } from '../state/useAppStore';
import { useTheme } from '../theme';

export default function RouteResult() {
  const { t, tf, lang } = useT();
  const { colors, palette } = useTheme();
  const { ids } = useLocalSearchParams<{ ids?: string }>();
  const toggleSaved = useAppStore((s) => s.toggleSaved);
  const savedRoutes = useAppStore((s) => s.saved.routes);

  const selected = useMemo(
    () => (ids ?? '').split(',').map((id) => allAttractions.find((a) => a.id === id)).filter((a): a is NonNullable<typeof a> => !!a),
    [ids]
  );
  const city = cityForAttraction(selected[0]?.id ?? '');
  const plan = usePlan(selected, city);
  const routeId = selected.map((a) => a.id).sort().join('+');
  const isSaved = savedRoutes.includes(routeId);

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('back')} onPress={() => (router.canGoBack() ? router.back() : router.navigate('/route'))} style={styles.iconBtn}>
          <Icon name="chevronLeft" size={22} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>{t('day1')}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={isSaved ? t('saved') : t('save')} onPress={() => toggleSaved('routes', routeId)} style={styles.iconBtn}>
          <Icon name="bookmark" size={20} color={isSaved ? palette.tealStrong : colors.text} fill={isSaved ? palette.pricePillBg : 'none'} />
        </Pressable>
      </View>

      <View style={[styles.summary, { backgroundColor: colors.summaryBg, borderColor: colors.border, borderWidth: 1 }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={[styles.summaryTitle, { color: colors.summaryText }]}>{t('optimalOrder')}</Text>
          {plan.savedMinutes > 0 && (
            <View style={[styles.savedPill, { backgroundColor: palette.pricePillBg }]}>
              <Text style={[styles.savedText, { color: palette.pricePillText }]}>{plan.savedMinutes} {t('savedMin')}</Text>
            </View>
          )}
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={styles.stat}><Text style={[styles.statLabel, { color: colors.summaryMuted }]}>{t('duration')}</Text><Text style={[styles.statValue, { color: colors.summaryText }]}>09:00–{plan.end}</Text></View>
          <View style={styles.stat}><Text style={[styles.statLabel, { color: colors.summaryMuted }]}>{t('transport')}</Text><PricePill price={{ amount: plan.transport, currency: plan.currency, approx: true }} /></View>
          <View style={styles.stat}><Text style={[styles.statLabel, { color: colors.summaryMuted }]}>{t('totalCost')}</Text><PricePill price={{ amount: plan.transport + plan.entry, currency: plan.currency, approx: true }} /></View>
        </View>
      </View>

      <Card>
        <View style={styles.stopRow}>
          <View style={[styles.hotelDot, { borderColor: colors.text }]} />
          <Text style={[styles.stopName, { fontSize: 14, color: colors.text }]}>{tf('hotel', { city: pick(city.name, lang) })}</Text>
          <Muted>09:00</Muted>
        </View>
        {plan.stops.map((s, i) => (
          <View key={s.attraction.id}>
            <View style={styles.legRow}>
              <View style={styles.lineCol}><View style={[styles.line, { backgroundColor: palette.oceanTeal }]} /></View>
              <View style={styles.legInfo}>
                {s.leg.mode === 'walk' ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Icon name="walk" size={16} color={colors.text} strokeWidth={2} />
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
              <View style={[styles.num, { backgroundColor: i === 0 ? palette.warmCoral : palette.accentFill }]}>
                <Text style={[styles.numText, { color: '#000000' }]}>{i + 1}</Text>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[styles.stopName, { color: colors.text }]}>{pick(s.attraction.name, lang)}</Text>
                <Text style={[styles.time, { color: colors.textMuted }, i === 0 && { color: palette.coralStrong, fontWeight: '700' }]}>
                  {i === 0 ? `${t('next')} · ` : ''}{s.arrive}–{s.leave} · {s.attraction.mins} {t('min')}
                </Text>
              </View>
              <PricePill price={s.attraction.price} />
            </View>
          </View>
        ))}
      </Card>

      <PrimaryButton label={t('startRoute')} icon="play" onPress={() => router.navigate({ pathname: '/navigate', params: { ids: plan.stops.map((s) => s.attraction.id).join(',') } })} />
      <RatesCredit />
    </Screen>
  );
}

const styles = StyleSheet.create({
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '700' },
  summary: { borderRadius: 18, padding: 16, gap: 12 },
  summaryTitle: { fontSize: 20, fontWeight: '800' },
  savedPill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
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
  num: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  numText: { fontSize: 13, fontWeight: '800' },
  stopName: { fontSize: 15, fontWeight: '700', flexShrink: 1 },
  time: { fontSize: 12.5 },
});

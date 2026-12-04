import { useMemo, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../components/AppText';
import { router, useLocalSearchParams } from 'expo-router';
import { Icon } from '../components/Icon';
import { Card, EmptyState, Muted, PricePill, RatesCredit, PrimaryButton, Screen } from '../components/ui';
import { useRouteCatalogLookup } from '../lib/catalog';
import { usePlan } from '../lib/live';
import { useFixedStart } from '../lib/location';
import { pick, useT } from '../i18n';
import { useTheme } from '../theme';

type Step =
  | { kind: 'leg'; index: number }
  | { kind: 'stop'; index: number };

/** Step-by-step guidance through the optimised route: travel leg → visit → next leg … */
export default function Navigate() {
  const { t, tf, lang } = useT();
  const { colors, palette } = useTheme();
  const { ids, walk, from } = useLocalSearchParams<{ ids?: string; walk?: string; from?: string }>();
  const walkOnly = walk === '1';
  const idList = useMemo(() => (ids ?? '').split(',').filter(Boolean), [ids]);
  const { selected, city } = useRouteCatalogLookup(idList);
  // Fixed for the whole walk-through: the order must not change on the way to the next stop.
  const start = useFixedStart(city, from);
  const plan = usePlan(selected, city, start, walkOnly);
  const steps: Step[] = plan.stops.flatMap((_, index) => [{ kind: 'leg', index } as Step, { kind: 'stop', index } as Step]);
  const [cur, setCur] = useState(0);
  const done = cur >= steps.length;
  const step = steps[Math.min(cur, steps.length - 1)];

  const openInMaps = (index: number) => {
    const to = plan.stops[index].attraction;
    const from = index === 0 ? start : plan.stops[index - 1].attraction;
    const mode = plan.stops[index].leg.mode === 'walk' ? 'walking' : 'transit';
    Linking.openURL(`https://www.google.com/maps/dir/?api=1&origin=${from.lat},${from.lng}&destination=${to.lat},${to.lng}&travelmode=${mode}`);
  };

  if (!steps.length) {
    return (
      <Screen>
        <EmptyState
          icon="route"
          message={t('pickTwo')}
          actionLabel={t('tabRoute')}
          onAction={() => router.navigate('/route')}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('back')}
          onPress={() => (router.canGoBack() ? router.back() : router.navigate('/route'))}
          style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.7 }]}
        >
          <Icon name="chevronLeft" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>{t('navTitle')}</Text>
        <Text style={[styles.counter, { color: colors.textMuted }]}>{tf('stepOf', { a: Math.min(cur + 1, steps.length), b: steps.length })}</Text>
      </View>
      <View style={[styles.progress, { backgroundColor: colors.borderSubtle }]} accessibilityLabel={tf('stepOf', { a: Math.min(cur + 1, steps.length), b: steps.length })}>
        <View style={[styles.progressFill, { width: `${(Math.min(cur, steps.length) / steps.length) * 100}%`, backgroundColor: palette.royalBlue }]} />
      </View>

      {done ? (
        <Card style={{ alignItems: 'center', paddingVertical: 32 }}>
          <View style={[styles.bigIcon, { backgroundColor: palette.lime }]}><Icon name="check" size={32} color="#17161B" strokeWidth={2.5} /></View>
          <Text style={[styles.headline, { color: colors.text }]}>{t('routeDone')}</Text>
        </Card>
      ) : step.kind === 'leg' ? (
        (() => {
          const s = plan.stops[step.index];
          const place = pick(s.attraction.name, lang);
          return (
            <Card style={{ gap: 14 }}>
              <View style={[styles.bigIcon, { backgroundColor: s.leg.mode === 'walk' ? palette.lavender : (s.leg.lineColor ?? '#CBD5E1') }]}>
                <Icon name={s.leg.mode === 'walk' ? 'walk' : 'route'} size={28} color={s.leg.mode === 'walk' ? palette.lavenderInk : '#000000'} strokeWidth={1.7} />
              </View>
              <Text style={[styles.headline, { color: colors.text }]} accessibilityRole="header">
                {s.leg.mode === 'walk' ? tf('walkTo', { place }) : tf('rideTo', { line: s.leg.line === 'Bus' ? t('bus') : (s.leg.line ?? 'Metro'), place })}
              </Text>
              {s.leg.detail && <Muted style={{ fontSize: 15 }}>{pick(s.leg.detail, lang)}</Muted>}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Text style={[styles.meta, { color: colors.text }]}>{s.leg.minutes} {t('min')}</Text>
                {s.leg.fare && <PricePill price={s.leg.fare} large />}
              </View>
              <Pressable
                accessibilityRole="link"
                onPress={() => openInMaps(step.index)}
                style={({ pressed }) => [
                  styles.mapsBtn,
                  { backgroundColor: colors.surfaceSubtle },
                  pressed && { opacity: 0.78 },
                ]}
              >
                <Icon name="external" size={16} color={colors.text} strokeWidth={1.8} />
                <Text style={[styles.mapsText, { color: colors.text }]}>{t('openInMaps')}</Text>
              </Pressable>
            </Card>
          );
        })()
      ) : (
        (() => {
          const s = plan.stops[step.index];
          return (
            <Card style={{ gap: 14 }}>
              <View style={[styles.bigIcon, { backgroundColor: palette.lime }]}>
                <Text style={styles.bigNum}>{step.index + 1}</Text>
              </View>
              <Text style={[styles.headline, { color: colors.text }]} accessibilityRole="header">{tf('arriveAt', { place: pick(s.attraction.name, lang) })}</Text>
              <Muted style={{ fontSize: 15 }}>{tf('stayFor', { m: s.attraction.mins })} · {s.arrive}–{s.leave}</Muted>
              <PricePill price={s.attraction.price} large />
            </Card>
          );
        })()
      )}

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('prevStep')}
          disabled={cur === 0}
          onPress={() => setCur(cur - 1)}
          style={({ pressed }) => [
            styles.prev,
            { borderColor: colors.border, backgroundColor: colors.surface },
            cur === 0 && { opacity: 0.4 },
            pressed && cur > 0 && { opacity: 0.78 },
          ]}
        >
          <Icon name="chevronLeft" size={22} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          {done ? (
            <PrimaryButton label={t('finishRoute')} tone="brand" onPress={() => router.navigate('/route')} />
          ) : (
            <PrimaryButton label={cur === steps.length - 1 ? t('finishRoute') : t('nextStep')} icon="arrowRight" onPress={() => setCur(cur + 1)} />
          )}
        </View>
      </View>

      <Text style={[styles.upcomingTitle, { color: colors.text }]}>{t('optimalOrder')}</Text>
      {plan.stops.map((s, i) => {
        const passed = cur > i * 2 + 1;
        const active = Math.floor(cur / 2) === i && !done;
        return (
          <View key={s.attraction.id} style={styles.upRow}>
            <View style={[styles.upDot, { backgroundColor: passed ? palette.royalBlue : active ? palette.lime : colors.surfaceSubtle }]}>
              {passed ? <Icon name="check" size={12} color="#FFFFFF" strokeWidth={2.5} /> : <Text style={[styles.upNum, { color: active ? '#17161B' : colors.textMuted }]}>{i + 1}</Text>}
            </View>
            <Text style={[styles.upName, { color: colors.text }, passed && { color: colors.textMuted, textDecorationLine: 'line-through' }]}>{pick(s.attraction.name, lang)}</Text>
            <Muted>{s.arrive}</Muted>
          </View>
        );
      })}
      <RatesCredit />
    </Screen>
  );
}

const styles = StyleSheet.create({
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '700' },
  counter: { fontSize: 13, fontWeight: '600', minWidth: 44, textAlign: 'right' },
  progress: { height: 6, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: 6 },
  bigIcon: { width: 64, height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  bigNum: { fontSize: 26, fontWeight: '800', color: '#000000' },
  headline: { fontSize: 22, fontWeight: '800', letterSpacing: -0.3, textAlign: 'left' },
  meta: { fontSize: 15, fontWeight: '700' },
  mapsBtn: { height: 44, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  mapsText: { fontSize: 14, fontWeight: '700' },
  prev: { width: 52, height: 52, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  upcomingTitle: { fontSize: 15, fontWeight: '700', marginTop: 4 },
  upRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  upDot: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  upNum: { fontSize: 11, fontWeight: '800' },
  upName: { flex: 1, fontSize: 14, fontWeight: '600' },
});

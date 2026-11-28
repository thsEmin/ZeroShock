import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Icon } from '../../components/Icon';
import { Badge, Card, H1, Muted, Screen, Segmented } from '../../components/ui';
import { findCountry } from '../../data/countries';
import { comparisonAZJP, type Severity } from '../../data/tokyo';
import { pick, useT } from '../../i18n';
import { useAppStore } from '../../state/useAppStore';
import { colors, palette } from '../../theme';

/** Azerbaijani ablative ("-dan/-dən") by vowel harmony: Azərbaycan → Azərbaycandan, Türkiyə → Türkiyədən. */
function ablativeAz(name: string) {
  const vowels = name.toLocaleLowerCase('az').match(/[aıouəeiöü]/g);
  const last = vowels ? vowels[vowels.length - 1] : 'a';
  return name + ('əeiöü'.includes(last) ? 'dən' : 'dan');
}

export default function Culture() {
  const { t, lang } = useT();
  const home = useAppStore((s) => s.homeIso2);
  const dest = useAppStore((s) => s.destIso2);
  const [tab, setTab] = useState<'diff' | 'sim'>('diff');
  const homeName = pick(findCountry(home).name, lang);
  const destName = pick(findCountry(dest).name, lang);

  // Demo data covers AZ → JP; other pairs come from the pre-generated comparisons table.
  const cmp = home === comparisonAZJP.home && dest === comparisonAZJP.dest ? comparisonAZJP : null;
  const sev = (s: Severity) => ({ high: t('high'), medium: t('medium'), low: t('low') }[s]);
  const diffCount = cmp ? cmp.groups.reduce((n, g) => n + g.items.length, 0) : 0;

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <H1>{t('cultureTitle')}</H1>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.pair}>{homeName} → {destName}</Text>
            <Muted>{lang === 'az' ? `${ablativeAz(homeName)} ${t('preparedFor')}` : `${t('preparedFor')} ${homeName}`}</Muted>
          </View>
          {cmp && (
            <View style={styles.gauge} accessibilityLabel={`${t('distance')} ${cmp.distance}`}>
              <Text style={styles.gaugeNum}>{cmp.distance}</Text>
              <Text style={styles.gaugeLabel}>{t('distance')}</Text>
            </View>
          )}
        </Card>

        {!cmp ? (
          <Card><Muted>{t('noComparison')}</Muted></Card>
        ) : (
          <>
            <Segmented
              value={tab}
              onChange={setTab}
              options={[
                { value: 'diff', label: `${t('differences')} · ${diffCount}` },
                { value: 'sim', label: `${t('similarities')} · ${cmp.similarities.length}` },
              ]}
            />
            {tab === 'diff' ? (
              cmp.groups.map((g) => (
                <View key={g.key} style={{ gap: 8 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Icon name="warning" size={14} color={palette.warmCoral} strokeWidth={2.4} />
                    <Text style={styles.groupTitle}>{t(g.key)}</Text>
                  </View>
                  <View style={styles.diffBox}>
                    {g.items.map((it, i) => (
                      <View key={i} style={[styles.row, i < g.items.length - 1 && styles.diffDivider]}>
                        <Badge label={sev(it.severity)} bg={colors.severity[it.severity].bg} fg={colors.severity[it.severity].text} />
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text style={styles.itemTitle}>{pick(it.title, lang)}</Text>
                          <Muted>{pick(it.detail, lang)}</Muted>
                        </View>
                      </View>
                    ))}
                  </View>
                </View>
              ))
            ) : (
              <View style={styles.simBox}>
                {cmp.similarities.map((s, i) => (
                  <View key={i} style={[styles.row, i < cmp.similarities.length - 1 && styles.simDivider]}>
                    <View style={styles.check}><Icon name="check" size={14} color="#fff" strokeWidth={3} /></View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={styles.itemTitle}>{pick(s.title, lang)}</Text>
                      <Muted>{pick(s.detail, lang)}</Muted>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </>
        )}
        <View style={{ height: 64 }} />
      </Screen>
      <Pressable accessibilityRole="button" onPress={() => router.navigate('/guide')} style={styles.fab}>
        <Icon name="chat" size={18} color="#fff" strokeWidth={2} />
        <Text style={styles.fabText}>{t('askGuide')}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  pair: { fontSize: 20, fontWeight: '800', color: colors.text, letterSpacing: -0.4 },
  gauge: { width: 72, height: 72, borderRadius: 36, borderWidth: 6, borderColor: palette.oceanTeal, alignItems: 'center', justifyContent: 'center' },
  gaugeNum: { fontSize: 20, fontWeight: '800', color: colors.text },
  gaugeLabel: { fontSize: 10.5, color: colors.textMuted },
  groupTitle: { fontSize: 12, fontWeight: '700', color: palette.coralStrong, letterSpacing: 0.5 },
  diffBox: { backgroundColor: palette.coralTint, borderWidth: 1, borderColor: palette.coralTintBorder, borderRadius: 14 },
  diffDivider: { borderBottomWidth: 1, borderBottomColor: palette.coralTintBorder },
  simBox: { backgroundColor: palette.tealTint, borderWidth: 1, borderColor: palette.tealTintBorder, borderRadius: 14 },
  simDivider: { borderBottomWidth: 1, borderBottomColor: palette.tealTintBorder },
  row: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', padding: 14 },
  itemTitle: { fontSize: 14, fontWeight: '600', color: colors.text },
  check: { width: 24, height: 24, borderRadius: 12, backgroundColor: palette.oceanTeal, alignItems: 'center', justifyContent: 'center' },
  fab: { position: 'absolute', right: 20, bottom: 16, height: 48, paddingHorizontal: 18, borderRadius: 24, backgroundColor: palette.tealStrong, flexDirection: 'row', alignItems: 'center', gap: 8, shadowColor: palette.oceanTeal, shadowOpacity: 0.3, shadowRadius: 10, elevation: 4 },
  fabText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});

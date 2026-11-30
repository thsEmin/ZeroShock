import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../../components/AppText';
import { router } from 'expo-router';
import { Icon } from '../../components/Icon';
import { Card, H1, H2, Muted, PrimaryButton, Screen, Segmented } from '../../components/ui';
import { findComparison, type Entry, type Severity } from '../../data/comparisons';
import { findCountry } from '../../data/countries';
import { pick, useT } from '../../i18n';
import { useAppStore } from '../../state/useAppStore';
import { useTheme } from '../../theme';

/** Azerbaijani ablative ("-dan/-dən") by vowel harmony: Azərbaycan → Azərbaycandan, Türkiyə → Türkiyədən. */
function ablativeAz(name: string) {
  const vowels = name.toLocaleLowerCase('az').match(/[aıouəeiöü]/g);
  const last = vowels ? vowels[vowels.length - 1] : 'a';
  const suffix = 'əeiöü'.includes(last) ? 'dən' : 'dan';
  if (name === name.toLocaleUpperCase('az')) return `${name}-${suffix}`; // abbreviations: ABŞ-dan
  return name + (name.endsWith('Respublikası') ? 'n' : '') + suffix;
}

export default function Culture() {
  const { t, lang } = useT();
  const { colors, palette } = useTheme();
  const home = useAppStore((s) => s.homeIso2);
  const dest = useAppStore((s) => s.destIso2);
  const setPair = useAppStore((s) => s.setCountryPair);
  const [tab, setTab] = useState<'diff' | 'shock' | 'sim' | 'tips'>('diff');
  const homeName = pick(findCountry(home).name, lang);
  const destName = pick(findCountry(dest).name, lang);
  const azName = pick(findCountry('AZ').name, lang);

  const cmp = findComparison(home, dest);
  const diffCount = cmp ? cmp.groups.reduce((n, g) => n + g.items.length, 0) : 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Screen>
        <H1>{t('cultureTitle')}</H1>
        <Card style={{ gap: 4 }}>
          <Text style={[styles.pair, { color: colors.text }]}>{homeName} → {destName}</Text>
          <Muted>{lang === 'az' ? `${ablativeAz(homeName)} ${t('preparedFor')}` : `${t('preparedFor')} ${homeName}`}</Muted>
        </Card>

        {!cmp ? (
          // Every pair involving Azerbaijan exists, so offer the two closest ones.
          <Card>
            <Muted>{t('noComparison')}</Muted>
            <PrimaryButton tone="brand" label={`${azName} → ${destName}`} onPress={() => setPair('AZ', dest)} />
            <PrimaryButton tone="brand" label={`${homeName} → ${azName}`} onPress={() => setPair(home, 'AZ')} />
          </Card>
        ) : (
          <>
            <Segmented
              compact
              value={tab}
              onChange={setTab}
              options={[
                { value: 'diff', label: t('differences'), sub: String(diffCount) },
                { value: 'shock', label: t('shocks'), sub: String(cmp.shocks.length) },
                { value: 'sim', label: t('similarities'), sub: String(cmp.similarities.length) },
                { value: 'tips', label: t('tips'), sub: String(cmp.tips.phrases.length) },
              ]}
            />
            {tab === 'diff' &&
              cmp.groups.map((g) => (
                <View key={g.key} style={{ gap: 8 }}>
                  <H2>{t(g.key)}</H2>
                  <EntryList items={g.items} />
                </View>
              ))}
            {tab === 'shock' && <EntryList items={cmp.shocks} />}
            {tab === 'sim' && <EntryList items={cmp.similarities} />}
            {tab === 'tips' && (
              <>
                <Card>
                  <H2>{t('greetingTip')}</H2>
                  <Muted>{pick(cmp.tips.greeting, lang)}</Muted>
                </Card>
                <Card>
                  <H2>{t('tippingTip')}</H2>
                  <Muted>{pick(cmp.tips.tipping, lang)}</Muted>
                </Card>
                <Card>
                  <H2>{t('phrases')}</H2>
                  {cmp.tips.phrases.map((f, i) => (
                    <View key={i} style={[styles.phrase, i > 0 && { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12 }]}>
                      <Text style={[styles.itemTitle, { color: colors.text }]} selectable>{f.local}</Text>
                      <Text style={[styles.pronunciation, { color: palette.tealStrong }]}>{f.pronunciation}</Text>
                      <Muted>{pick(f.meaning, lang)}</Muted>
                    </View>
                  ))}
                </Card>
              </>
            )}
          </>
        )}
        <View style={{ height: 64 }} />
      </Screen>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.navigate('/guide')}
        style={[styles.fab, { backgroundColor: palette.accentFill, shadowColor: palette.oceanTeal }]}
      >
        <Icon name="chat" size={18} color={palette.onAccent} strokeWidth={2} />
        <Text style={[styles.fabText, { color: palette.onAccent }]}>{t('askGuide')}</Text>
      </Pressable>
    </View>
  );
}

const severityOrder: Record<Severity, number> = { high: 0, medium: 1, low: 2 };

/** One card of entries, most serious first. Only the serious ones are called out. */
function EntryList({ items }: { items: (Entry & { severity?: Severity })[] }) {
  const { t, lang } = useT();
  const { colors, palette } = useTheme();
  const rank = (e: { severity?: Severity }) => severityOrder[e.severity ?? 'low'];
  const sorted = [...items].sort((a, b) => rank(a) - rank(b));
  return (
    <Card style={styles.list}>
      {sorted.map((it, i) => (
        <View key={i} style={[styles.entry, i > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}>
          {it.severity === 'high' && <Text style={[styles.important, { color: palette.coralStrong }]}>{t('important')}</Text>}
          <Text style={[styles.entryTitle, { color: colors.text }]}>{pick(it.title, lang)}</Text>
          <Muted style={styles.entryDetail}>{pick(it.detail, lang)}</Muted>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  pair: { fontSize: 20, fontWeight: '800', letterSpacing: -0.4 },
  list: { paddingVertical: 0, gap: 0 },
  entry: { paddingVertical: 14, gap: 4 },
  important: { fontSize: 12, fontWeight: '700' },
  entryTitle: { fontSize: 15, fontWeight: '700' },
  entryDetail: { fontSize: 13.5, lineHeight: 20 },
  itemTitle: { fontSize: 14, fontWeight: '600' },
  phrase: { gap: 2 },
  pronunciation: { fontSize: 13, fontStyle: 'italic' },
  fab: { position: 'absolute', right: 20, bottom: 16, height: 48, paddingHorizontal: 18, borderRadius: 24, flexDirection: 'row', alignItems: 'center', gap: 8, shadowOpacity: 0.3, shadowRadius: 10, elevation: 4 },
  fabText: { fontWeight: '700', fontSize: 15 },
});

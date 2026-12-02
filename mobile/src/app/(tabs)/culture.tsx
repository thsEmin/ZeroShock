import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../../components/AppText';
import { router } from 'expo-router';
import { Icon } from '../../components/Icon';
import { Card, CountryFlag, EmptyState, H1, H2, Muted, PrimaryButton, Screen, Segmented } from '../../components/ui';
import { findComparison, type Entry, type Severity } from '../../data/comparisons';
import { useCountry, useCountryCatalog } from '../../lib/catalog';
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
  const { colors, palette, isDark } = useTheme();
  const home = useAppStore((s) => s.homeIso2);
  const dest = useAppStore((s) => s.destIso2);
  const setPair = useAppStore((s) => s.setCountryPair);
  const swapCountries = useAppStore((s) => s.swapCountries);
  const markActivity = useAppStore((s) => s.markActivity);
  useEffect(() => {
    markActivity('exploredCulture');
  }, [markActivity]);
  const [tab, setTab] = useState<'diff' | 'shock' | 'sim' | 'tips'>('diff');
  const homeCountry = useCountry(home);
  const destCountry = useCountry(dest);
  const azCountry = useCountry('AZ');
  useCountryCatalog(dest, home, lang);
  const homeName = pick(homeCountry.name, lang);
  const destName = pick(destCountry.name, lang);
  const azName = pick(azCountry.name, lang);

  const cmp = findComparison(home, dest);
  const diffCount = cmp ? cmp.groups.reduce((n, g) => n + g.items.length, 0) : 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Screen>
        <H1>{t('cultureTitle')}</H1>
        <Card style={[styles.bannerCard, { backgroundColor: palette.royalBlue, borderWidth: 0 }]}>
          <View style={styles.bannerOrb1} pointerEvents="none" />
          <View style={styles.bannerOrb2} pointerEvents="none" />
          <View style={styles.bannerMain}>
            <View style={styles.countrySide}>
              <Text style={styles.sideLabel} numberOfLines={1}>{t('homeCountry')}</Text>
              <View style={styles.countryRow}>
                <CountryFlag code={home} size="lg" />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.countryName} numberOfLines={2}>{homeName}</Text>
                  <Text style={styles.countryIso}>{home}</Text>
                </View>
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('swap')}
              onPress={swapCountries}
              style={({ pressed }) => [
                styles.swapBadge,
                { backgroundColor: palette.lime },
                pressed && { opacity: 0.8 },
              ]}
            >
              <View style={{ transform: [{ rotate: '90deg' }] }}>
                <Icon name="swap" size={16} color="#17161B" strokeWidth={1.9} />
              </View>
            </Pressable>

            <View style={[styles.countrySide, { alignItems: 'flex-end' }]}>
              <Text style={[styles.sideLabel, { textAlign: 'right' }]} numberOfLines={1}>{t('destination')}</Text>
              <View style={[styles.countryRow, { justifyContent: 'flex-end' }]}>
                <View style={{ flex: 1, minWidth: 0, alignItems: 'flex-end' }}>
                  <Text style={[styles.countryName, { textAlign: 'right' }]} numberOfLines={2}>{destName}</Text>
                  <Text style={styles.countryIso}>{dest}</Text>
                </View>
                <CountryFlag code={dest} size="lg" />
              </View>
            </View>
          </View>

          <View style={[styles.bannerFooter, { backgroundColor: palette.lavender }]}>
            <Text style={[styles.bannerFooterText, { color: palette.lavenderInk }]}>
              {lang === 'az' ? `${ablativeAz(homeName)} ${t('preparedFor')}` : `${t('preparedFor')} ${homeName}`}
            </Text>
          </View>
        </Card>

        {!cmp ? (
          // Every pair involving Azerbaijan exists, so offer the two closest ones.
          <Card>
            <EmptyState card={false} icon="globe" message={t('noComparison')} />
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
                    <View key={i} style={[styles.phrase, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.borderSubtle, paddingTop: 12 }]}>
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
        style={({ pressed }) => [
          styles.fab,
          { backgroundColor: isDark ? '#0D0D12' : '#17161B' },
          isDark && { borderWidth: 1, borderColor: colors.border },
          pressed && { opacity: 0.88 },
        ]}
      >
        <View style={[styles.fabBadge, { backgroundColor: palette.lime }]}>
          <Icon name="chat" size={15} color="#17161B" strokeWidth={1.9} />
        </View>
        <Text style={styles.fabText}>{t('askGuide')}</Text>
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
        <View key={i} style={[styles.entry, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.borderSubtle }]}>
          {it.severity === 'high' && <Text style={[styles.important, { color: palette.coralStrong }]}>{t('important')}</Text>}
          <Text style={[styles.entryTitle, { color: colors.text }]}>{pick(it.title, lang)}</Text>
          <Muted style={styles.entryDetail}>{pick(it.detail, lang)}</Muted>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  bannerCard: { padding: 0, gap: 0, overflow: 'hidden', position: 'relative' },
  bannerOrb1: { position: 'absolute', right: -30, top: -30, width: 136, height: 136, borderRadius: 68, backgroundColor: 'rgba(255,255,255,0.12)' },
  bannerOrb2: { position: 'absolute', left: -24, bottom: 16, width: 88, height: 88, borderRadius: 44, backgroundColor: 'rgba(255,255,255,0.08)' },
  bannerMain: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 18 },
  countrySide: { flex: 1, minWidth: 0, gap: 6 },
  sideLabel: { color: '#DAD9FB', fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  countryRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  countryName: { color: '#FFFFFF', fontSize: 16.5, fontWeight: '700', letterSpacing: -0.2 },
  countryIso: { color: 'rgba(255,255,255,0.72)', fontSize: 11.5, fontWeight: '600', marginTop: 1 },
  swapBadge: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  bannerFooter: { paddingHorizontal: 18, paddingVertical: 11 },
  bannerFooterText: { fontSize: 12.5, fontWeight: '600' },
  list: { paddingVertical: 0, gap: 0 },
  entry: { paddingVertical: 14, gap: 4 },
  important: { fontSize: 12, fontWeight: '700' },
  entryTitle: { fontSize: 15, fontWeight: '700' },
  entryDetail: { fontSize: 13.5, lineHeight: 20 },
  itemTitle: { fontSize: 14, fontWeight: '600' },
  phrase: { gap: 2 },
  pronunciation: { fontSize: 13, fontStyle: 'italic' },
  fab: { position: 'absolute', right: 20, bottom: 16, height: 48, paddingLeft: 10, paddingRight: 16, borderRadius: 24, flexDirection: 'row', alignItems: 'center', gap: 9, shadowColor: '#17161B', shadowOpacity: 0.16, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
  fabBadge: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  fabText: { color: '#FFFFFF', fontWeight: '600', fontSize: 14 },
});

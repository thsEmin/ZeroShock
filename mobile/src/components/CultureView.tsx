import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { BrochureLauncher } from './BrochureLauncher';
import { Icon } from './Icon';
import { Card, CountryFlag, EmptyState, Grid, H1, Muted, PrimaryButton, Screen, Segmented } from './ui';
import { useWide } from '../lib/layout';
import { findComparison, type Entry, type Severity } from '../data/comparisons';
import { useCountry, useCountryCatalog } from '../lib/catalog';
import { pick, useT } from '../i18n';
import { useAppStore } from '../state/useAppStore';
import { useTheme } from '../theme';

/** Azerbaijani ablative ("-dan/-dən") by vowel harmony: Azərbaycan → Azərbaycandan, Türkiyə → Türkiyədən. */
function ablativeAz(name: string) {
  const vowels = name.toLocaleLowerCase('az').match(/[aıouəeiöü]/g);
  const last = vowels ? vowels[vowels.length - 1] : 'a';
  const suffix = 'əeiöü'.includes(last) ? 'dən' : 'dan';
  if (name === name.toLocaleUpperCase('az')) return `${name}-${suffix}`; // abbreviations: ABŞ-dan
  return name + (name.endsWith('Respublikası') ? 'n' : '') + suffix;
}

export function CultureView({ switcher }: { switcher?: ReactNode }) {
  const { t, lang } = useT();
  const { colors, palette } = useTheme();
  const home = useAppStore((s) => s.homeIso2);
  const dest = useAppStore((s) => s.destIso2);
  const setPair = useAppStore((s) => s.setCountryPair);
  const swapCountries = useAppStore((s) => s.swapCountries);
  const markActivity = useAppStore((s) => s.markActivity);
  useEffect(() => {
    markActivity('exploredCulture');
  }, [markActivity]);
  const [tab, setTab] = useState<'diff' | 'shock' | 'sim' | 'tips'>('diff');
  const wide = useWide();
  const [openMap, setOpenMap] = useState<Record<string, boolean>>({});
  const isSectionOpen = (key: string, defaultOpen = false) => openMap[key] ?? defaultOpen;
  const toggleSection = (key: string, defaultOpen = false) =>
    setOpenMap((prev) => ({ ...prev, [key]: !(prev[key] ?? defaultOpen) }));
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
      <Screen width="wide">
        {switcher}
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
            {tab === 'diff' && (
              <Grid gap={10}>
                {cmp.groups.map((g, idx) => {
                  const secKey = `diff:${home}:${dest}:${g.key}`;
                  const defaultOpen = idx === 0;
                  return (
                    <AccordionCard
                      key={secKey}
                      title={t(g.key)}
                      count={g.items.length}
                      open={isSectionOpen(secKey, defaultOpen)}
                      onToggle={() => toggleSection(secKey, defaultOpen)}
                    >
                      <EntryRows items={g.items} />
                    </AccordionCard>
                  );
                })}
              </Grid>
            )}
            {(tab === 'shock' || tab === 'sim') && (
              // Desktop splits the list over two cards side by side, so lines stay short enough to read.
              <Grid gap={10}>
                {splitInHalf(tab === 'shock' ? cmp.shocks : cmp.similarities, wide).map((items, i) => (
                  <Card key={i} style={styles.list}>
                    <EntryRows items={items} />
                  </Card>
                ))}
              </Grid>
            )}
            {tab === 'tips' && (
              <Grid gap={10}>
                <AccordionCard title={t('greetingTip')}>
                  <Muted style={styles.tipBody}>{pick(cmp.tips.greeting, lang)}</Muted>
                </AccordionCard>
                <AccordionCard title={t('tippingTip')}>
                  <Muted style={styles.tipBody}>{pick(cmp.tips.tipping, lang)}</Muted>
                </AccordionCard>
                <AccordionCard
                  title={t('phrases')}
                  count={cmp.tips.phrases.length}
                >
                  <View style={styles.accordionBodyList}>
                    {cmp.tips.phrases.map((f, i) => (
                      <View
                        key={i}
                        style={[
                          styles.phrase,
                          i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.borderSubtle, paddingTop: 12 },
                        ]}
                      >
                        <Text style={[styles.itemTitle, { color: colors.text }]} selectable>{f.local}</Text>
                        <Text style={[styles.pronunciation, { color: palette.tealStrong }]}>{f.pronunciation}</Text>
                        <Muted>{pick(f.meaning, lang)}</Muted>
                      </View>
                    ))}
                  </View>
                </AccordionCard>
              </Grid>
            )}
          </>
        )}
        <View style={{ height: 64 }} />
      </Screen>
      <BrochureLauncher />
    </View>
  );
}

function splitInHalf<T>(items: T[], split: boolean): T[][] {
  if (!split || items.length < 2) return [items];
  const mid = Math.ceil(items.length / 2);
  return [items.slice(0, mid), items.slice(mid)];
}

const severityOrder: Record<Severity, number> = { high: 0, medium: 1, low: 2 };

const sortBySeverity = (items: (Entry & { severity?: Severity })[]) =>
  [...items].sort((a, b) => severityOrder[a.severity ?? 'low'] - severityOrder[b.severity ?? 'low']);

/** Section card with a title and optional count badge. With `onToggle` it collapses; without, it stays open. */
function AccordionCard({
  title,
  count,
  open = true,
  onToggle,
  children,
}: {
  title: string;
  count?: number;
  open?: boolean;
  onToggle?: () => void;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <Card style={styles.accordionCard}>
      <Pressable
        accessibilityRole={onToggle ? 'button' : 'header'}
        accessibilityState={onToggle ? { expanded: open } : undefined}
        disabled={!onToggle}
        onPress={onToggle}
        style={({ pressed }) => [styles.accordionHeader, pressed && { opacity: 0.76 }]}
      >
        <View style={styles.accordionTitleRow}>
          <Text style={[styles.accordionTitle, { color: colors.text }]}>{title}</Text>
          {typeof count === 'number' && (
            <View style={[styles.countPill, { backgroundColor: colors.surfaceSubtle }]}>
              <Text style={[styles.countPillText, { color: colors.textMuted }]}>{count}</Text>
            </View>
          )}
        </View>
        {onToggle && (
          <View style={open ? { transform: [{ rotate: '180deg' }] } : undefined}>
            <Icon name="chevronDown" size={18} color={colors.textMuted} strokeWidth={2} />
          </View>
        )}
      </Pressable>
      {open && (
        <View style={[styles.accordionContent, { borderTopColor: colors.borderSubtle }]}>
          {children}
        </View>
      )}
    </Card>
  );
}

/** Entry rows with their text shown, used inside Culture cards. */
function EntryRows({ items }: { items: (Entry & { severity?: Severity })[] }) {
  const { t, lang } = useT();
  const { colors, palette, isDark } = useTheme();
  const sorted = sortBySeverity(items);
  const importantBlue = isDark ? '#5B7FFF' : palette.royalBlue;
  return (
    <View>
      {sorted.map((it, i) => (
        <View key={i} style={[styles.entry, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.borderSubtle }]}>
          {it.severity === 'high' && <Text style={[styles.important, { color: importantBlue }]}>{t('important')}</Text>}
          <Text style={[styles.entryTitle, { color: colors.text }]}>{pick(it.title, lang)}</Text>
          <Muted style={styles.entryDetail}>{pick(it.detail, lang)}</Muted>
        </View>
      ))}
    </View>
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
  accordionCard: { padding: 0, gap: 0, overflow: 'hidden' },
  accordionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 16, paddingVertical: 15 },
  accordionTitleRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  accordionTitle: { fontSize: 16.5, fontWeight: '700', letterSpacing: -0.2 },
  countPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  countPillText: { fontSize: 12, fontWeight: '700' },
  accordionContent: { paddingHorizontal: 16, paddingBottom: 10, borderTopWidth: StyleSheet.hairlineWidth },
  accordionBodyList: { gap: 10, paddingTop: 12 },
  tipBody: { paddingTop: 12, fontSize: 14, lineHeight: 20 },
  entry: { paddingVertical: 14, gap: 4 },
  important: { fontSize: 12, fontWeight: '700' },
  entryTitle: { fontSize: 15, fontWeight: '700' },
  entryDetail: { fontSize: 13.5, lineHeight: 20 },
  itemTitle: { fontSize: 14, fontWeight: '600' },
  phrase: { gap: 2 },
  pronunciation: { fontSize: 13, fontStyle: 'italic' },
});

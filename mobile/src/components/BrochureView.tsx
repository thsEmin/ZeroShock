// The three panels of the tri-fold travel brochure. Presentational only: everything comes from
// buildBrochureData, so the screen, the print sheet and the PNG export show the same content.
import { useState, type ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Path } from 'react-native-svg';
import { Text } from './AppText';
import type { BrochureData, BrochureNote, BrochureSpot } from '../lib/brochure';
import { bt } from '../i18n/brochure';

export const brochureColors = {
  paper: '#F7F2E8',
  paperAlt: '#EFE6D5',
  ink: '#1E1B16',
  inkSoft: '#5E564A',
  rule: '#D8CBB4',
  terracotta: '#B4472C',
  teal: '#1F4F59',
  tealSoft: '#DCE6E3',
  gold: '#B38A35',
} as const;
const c = brochureColors;

export const SERIF = Platform.select({ web: 'Georgia, "Times New Roman", Times, serif', ios: 'Georgia', default: 'serif' }) as string;

type PanelProps = { data: BrochureData; width: number; height?: number; last?: boolean };

/** Panels side by side (desktop, print, "full spread"), or one panel by index (mobile pager). */
export function BrochureSpread({ data, panelWidth, panelHeight, style }: { data: BrochureData; panelWidth: number; panelHeight?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.spread, style]}>
      {[0, 1, 2].map((i) => (
        <BrochurePanel key={i} index={i} data={data} width={panelWidth} height={panelHeight} last={i === 2} />
      ))}
    </View>
  );
}

export function BrochurePanel({ index, ...props }: PanelProps & { index: number }) {
  if (index === 0) return <CoverPanel {...props} />;
  if (index === 1) return <CulturePanel {...props} />;
  return <FoodPanel {...props} />;
}

function Panel({ width, height, last, children }: { width: number; height?: number; last?: boolean; children: ReactNode }) {
  return (
    <View style={[styles.panel, { width, height, minHeight: height ? undefined : width * 1.9 }]}>
      {children}
      {!last && (
        <View pointerEvents="none" style={styles.fold}>
          <View style={styles.foldShade} />
          <View style={styles.foldLine} />
        </View>
      )}
    </View>
  );
}

function Kicker({ n, label, color = c.terracotta }: { n?: string; label: string; color?: string }) {
  return (
    <Text style={[styles.kicker, { color }]} numberOfLines={1}>
      {n ? `${n}  ·  ` : ''}{label.toLocaleUpperCase()}
    </Text>
  );
}

function Heading({ children, size = 26 }: { children: string; size?: number }) {
  return <Text style={[styles.heading, { fontSize: size, lineHeight: size * 1.12 }]}>{children}</Text>;
}

function BrandMark() {
  return (
    <View style={styles.brandRow}>
      <Image source={require('../../assets/zeroshock-mark.png')} style={styles.brandIcon} contentFit="contain" />
      <Text style={styles.brandText}>ZeroShock</Text>
    </View>
  );
}

// ---- Panel 1: cover & quick guide
function CoverPanel({ data, ...p }: PanelProps) {
  const [heroFailed, setHeroFailed] = useState(false);
  const showPhoto = data.hero && !heroFailed;
  return (
    <Panel {...p}>
      <View style={styles.coverTop}>
        <BrandMark />
        <Text style={styles.edition} numberOfLines={1}>{bt(data.lang, 'edition')}</Text>
      </View>

      <View style={styles.hero}>
        {showPhoto ? (
          <Image
            source={data.hero!.photo}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={200}
            onError={() => setHeroFailed(true)}
            accessibilityLabel={data.city}
          />
        ) : (
          <View style={[StyleSheet.absoluteFill, styles.heroFallback]}>
            <Text style={styles.heroFallbackCode}>{data.dest.code}</Text>
            <Text style={styles.heroFallbackCity}>{data.city}</Text>
          </View>
        )}
        <View style={styles.routeBadge}>
          <Text style={styles.routeBadgeText}>{data.home.code}  →  {data.dest.code}</Text>
        </View>
      </View>

      <Text style={styles.route} numberOfLines={1}>{data.route.toLocaleUpperCase()}</Text>
      <Text style={styles.coverTitle} numberOfLines={2} adjustsFontSizeToFit>{data.title}</Text>
      <Text style={styles.tagline} numberOfLines={2}>{data.tagline}</Text>

      {data.distance != null && (
        <View style={styles.gap}>
          <View style={styles.gapHead}>
            <Text style={styles.factLabel}>{bt(data.lang, 'cultureGap').toLocaleUpperCase()}</Text>
            <Text style={styles.gapValue}>{data.distance}/100 · {data.distanceLabel}</Text>
          </View>
          <View style={styles.gapTrack}>
            <View style={[styles.gapFill, { width: `${Math.max(4, data.distance)}%` }]} />
          </View>
        </View>
      )}

      <View style={styles.facts}>
        {data.facts.map((f) => (
          <View key={f.key} style={styles.fact}>
            <Text style={styles.factLabel} numberOfLines={1}>{f.label.toLocaleUpperCase()}</Text>
            <Text style={styles.factValue} numberOfLines={1}>{f.value}</Text>
            {f.note ? <Text style={styles.factNote} numberOfLines={1}>{f.note}</Text> : null}
          </View>
        ))}
      </View>

      <View style={{ flex: 1 }} />
      <Text style={styles.footer}>{bt(data.lang, 'madeWith')} · zeroshock</Text>
    </Panel>
  );
}

// ---- Panel 2: culture shock & etiquette
function CulturePanel({ data, ...p }: PanelProps) {
  const t = (k: Parameters<typeof bt>[1]) => bt(data.lang, k);
  return (
    <Panel {...p}>
      <Kicker n="02" label={t('cultureKicker')} />
      <Heading>{t('cultureHeading')}</Heading>
      <View style={styles.ruleLine} />

      {!data.hasCulture ? (
        <View style={styles.noteBox}>
          <Text style={styles.body}>{t('noCulture')}</Text>
        </View>
      ) : (
        <>
          <View style={{ gap: 12 }}>
            {data.shocks.map((s, i) => (
              <View key={i} style={styles.shock}>
                <Text style={styles.shockNum}>{String(i + 1).padStart(2, '0')}</Text>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.itemTitle} numberOfLines={2}>{s.title}</Text>
                  {s.detail ? <Text style={styles.small} numberOfLines={3}>{s.detail}</Text> : null}
                </View>
              </View>
            ))}
          </View>

          <View style={styles.doDont}>
            <DoList kind="do" label={t('doLabel')} items={data.dos} />
            <DoList kind="dont" label={t('dontLabel')} items={data.donts} />
          </View>

          {data.phrases.length > 0 && (
            <View style={styles.phraseBox}>
              <Text style={[styles.kicker, { color: c.teal, marginBottom: 6 }]}>{t('sayIt').toLocaleUpperCase()}</Text>
              {data.phrases.map((ph, i) => (
                <View key={i} style={i > 0 ? styles.phraseSep : undefined}>
                  <Text style={styles.phraseLocal} numberOfLines={1}>{ph.local}</Text>
                  <Text style={styles.small} numberOfLines={1}>{ph.pronunciation} — {ph.meaning}</Text>
                </View>
              ))}
            </View>
          )}
        </>
      )}
      <View style={{ flex: 1 }} />
      {data.familiar ? (
        <Text style={styles.footer} numberOfLines={2}>{t('familiarLabel')}: {data.familiar}</Text>
      ) : null}
    </Panel>
  );
}

function DoList({ kind, label, items }: { kind: 'do' | 'dont'; label: string; items: BrochureNote[] }) {
  if (!items.length) return null;
  const color = kind === 'do' ? c.teal : c.terracotta;
  return (
    <View style={{ gap: 6 }}>
      <View style={styles.doHead}>
        <View style={[styles.doBadge, { backgroundColor: color }]}>
          <Svg width={10} height={10} viewBox="0 0 24 24">
            <Path
              d={kind === 'do' ? 'M5 12.5l4.5 4.5L19 7.5' : 'M6.5 6.5l11 11M17.5 6.5l-11 11'}
              stroke="#FFFFFF"
              strokeWidth={3.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </Svg>
        </View>
        <Text style={[styles.kicker, { color }]}>{label.toLocaleUpperCase()}</Text>
      </View>
      {items.map((it, i) => (
        <Text key={i} style={styles.listItem} numberOfLines={2}>{it.title}</Text>
      ))}
    </View>
  );
}

// ---- Panel 3: food & local spots
function FoodPanel({ data, ...p }: PanelProps) {
  const t = (k: Parameters<typeof bt>[1]) => bt(data.lang, k);
  return (
    <Panel {...p}>
      <Kicker n="03" label={t('foodKicker')} color={c.teal} />
      <Heading>{t('foodHeading')}</Heading>
      <View style={styles.ruleLine} />

      <Text style={[styles.kicker, styles.sectionLabel]}>{t('localPicks').toLocaleUpperCase()}</Text>
      <View style={{ gap: 10 }}>
        {data.localSpots.map((s, i) => <Spot key={i} spot={s} />)}
      </View>

      {data.familiarSpots.length > 0 && (
        <>
          <Text style={[styles.kicker, styles.sectionLabel, { marginTop: 14 }]}>{t('familiarPicks').toLocaleUpperCase()}</Text>
          <View style={{ gap: 10 }}>
            {data.familiarSpots.map((s, i) => <Spot key={i} spot={s} />)}
          </View>
        </>
      )}

      {(data.greeting || data.tipping) && (
        <View style={styles.tipBox}>
          {data.tipping ? (
            <Text style={styles.small} numberOfLines={3}>
              <Text style={styles.tipLabel}>{t('tipping')}. </Text>
              {data.tipping}
            </Text>
          ) : null}
          {data.greeting ? (
            <Text style={styles.small} numberOfLines={3}>
              <Text style={styles.tipLabel}>{t('greeting')}. </Text>
              {data.greeting}
            </Text>
          ) : null}
        </View>
      )}

      <View style={{ flex: 1 }} />
      <Text style={styles.footer}>{t('pricesNote')} · {data.route}</Text>
    </Panel>
  );
}

function Spot({ spot }: { spot: BrochureSpot }) {
  const meta = [spot.kind, spot.area].filter(Boolean).join(' · ');
  return (
    <View style={styles.spot}>
      <View style={styles.spotHead}>
        <Text style={styles.spotName} numberOfLines={1}>{spot.name}</Text>
        {spot.price ? <Text style={styles.spotPrice} numberOfLines={1}>{spot.price}</Text> : null}
      </View>
      <Text style={styles.small} numberOfLines={1}>{meta}</Text>
      {spot.diets.length > 0 && (
        <View style={styles.diets}>
          {spot.diets.map((d) => (
            <Text key={d} style={styles.diet}>{d}</Text>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  spread: { flexDirection: 'row', alignItems: 'stretch', backgroundColor: c.paper, borderRadius: 4, overflow: 'hidden' },
  panel: { backgroundColor: c.paper, paddingHorizontal: 22, paddingTop: 22, paddingBottom: 18, position: 'relative', overflow: 'hidden' },
  fold: { position: 'absolute', top: 0, bottom: 0, right: 0, width: 14, flexDirection: 'row', justifyContent: 'flex-end' },
  foldShade: { flex: 1, backgroundColor: 'rgba(60,40,10,0.025)' },
  foldLine: { width: StyleSheet.hairlineWidth, backgroundColor: c.rule },

  kicker: { fontSize: 10, fontWeight: '700', letterSpacing: 1.6, color: c.terracotta },
  heading: { fontFamily: SERIF, color: c.ink, marginTop: 8, letterSpacing: -0.3 },
  ruleLine: { height: 2, width: 36, backgroundColor: c.ink, marginTop: 12, marginBottom: 16 },
  body: { fontSize: 13, lineHeight: 19, color: c.ink },
  small: { fontSize: 11.5, lineHeight: 16, color: c.inkSoft },
  itemTitle: { fontSize: 13, lineHeight: 17, fontWeight: '700', color: c.ink, marginBottom: 2 },
  footer: { fontSize: 9.5, letterSpacing: 0.4, color: c.inkSoft, marginTop: 14 },

  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  brandIcon: { width: 18, height: 18 },
  brandText: { fontSize: 12, fontWeight: '800', letterSpacing: 0.2, color: c.ink },
  coverTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  edition: { flexShrink: 1, fontSize: 9, fontWeight: '600', letterSpacing: 1.2, color: c.inkSoft, textTransform: 'uppercase' },
  hero: { marginTop: 14, aspectRatio: 4 / 3.3, borderRadius: 3, overflow: 'hidden', backgroundColor: c.teal },
  heroFallback: { backgroundColor: c.teal, alignItems: 'center', justifyContent: 'center', gap: 4 },
  heroFallbackCode: { fontFamily: SERIF, fontSize: 72, color: '#F7F2E8', letterSpacing: 4 },
  heroFallbackCity: { fontSize: 11, fontWeight: '700', letterSpacing: 2, color: c.tealSoft, textTransform: 'uppercase' },
  routeBadge: { position: 'absolute', left: 10, bottom: 10, backgroundColor: c.paper, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  routeBadgeText: { fontSize: 11, fontWeight: '800', letterSpacing: 1, color: c.ink },
  route: { marginTop: 16, fontSize: 10, fontWeight: '700', letterSpacing: 1.6, color: c.terracotta },
  coverTitle: { fontFamily: SERIF, fontSize: 40, lineHeight: 44, color: c.ink, marginTop: 4, letterSpacing: -0.6 },
  tagline: { fontFamily: SERIF, fontStyle: 'italic', fontSize: 15, lineHeight: 20, color: c.inkSoft, marginTop: 4 },

  gap: { marginTop: 16, gap: 6 },
  gapHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 },
  gapValue: { fontSize: 11, fontWeight: '700', color: c.ink },
  gapTrack: { height: 4, borderRadius: 2, backgroundColor: c.paperAlt, overflow: 'hidden' },
  gapFill: { height: 4, borderRadius: 2, backgroundColor: c.terracotta },

  facts: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.rule },
  fact: { width: '50%', paddingTop: 10, paddingRight: 8, gap: 1 },
  factLabel: { fontSize: 8.5, fontWeight: '700', letterSpacing: 1.3, color: c.inkSoft },
  factValue: { fontSize: 13.5, fontWeight: '700', color: c.ink },
  factNote: { fontSize: 10, color: c.inkSoft },

  shock: { flexDirection: 'row', gap: 10 },
  shockNum: { fontFamily: SERIF, fontSize: 22, lineHeight: 24, color: c.terracotta, width: 28 },
  doDont: { marginTop: 18, gap: 14 },
  doHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  doBadge: { width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  listItem: { fontSize: 12, lineHeight: 16, color: c.ink, paddingLeft: 22 },
  noteBox: { backgroundColor: c.paperAlt, borderRadius: 3, padding: 14 },
  phraseBox: { marginTop: 18, backgroundColor: c.tealSoft, borderRadius: 3, padding: 12 },
  phraseSep: { marginTop: 8, paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(31,79,89,0.25)' },
  phraseLocal: { fontFamily: SERIF, fontSize: 16, color: c.teal },

  sectionLabel: { color: c.inkSoft, marginBottom: 8 },
  spot: { gap: 2, paddingBottom: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.rule },
  spotHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
  spotName: { flexShrink: 1, fontFamily: SERIF, fontSize: 16, color: c.ink },
  spotPrice: { fontSize: 10.5, fontWeight: '700', color: c.teal },
  diets: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 3 },
  diet: { fontSize: 9, fontWeight: '700', letterSpacing: 0.6, color: c.gold, borderWidth: 1, borderColor: c.gold, borderRadius: 999, paddingHorizontal: 6, paddingVertical: 1 },
  tipBox: { marginTop: 16, borderLeftWidth: 2, borderLeftColor: c.gold, paddingLeft: 10, gap: 6 },
  tipLabel: { fontWeight: '700', color: c.ink },
});

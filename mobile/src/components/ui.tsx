import { Children, useState, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { Image, type ImageSource } from 'expo-image';
import { Platform, Pressable, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle, Linking } from 'react-native';
import { Text } from './AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { useSecondCurrency } from '../state/useAppStore';
import { useRates } from '../state/useRates';
import { useT } from '../i18n';
import { countryFlag, countryFlagUrl } from '../data/countries';
import { priceLabel, type Price } from '../data/money';
import { Icon, type IconName } from './Icon';
import { LoadingLogo } from './LoadingLogo';
import { FEED_CONTENT_MAX, NARROW_CONTENT_MAX, WIDE_CONTENT_MAX, useWide } from '../lib/layout';

export function Screen({
  children,
  scroll = true,
  padded = true,
  scrollRef,
  width = 'narrow',
}: {
  children: ReactNode;
  scroll?: boolean;
  padded?: boolean;
  scrollRef?: RefObject<ComponentRef<typeof ScrollView> | null>;
  /** On wide screens: 'wide' fills the desktop width, 'feed' is a wider single column, 'narrow' keeps the phone column. */
  width?: 'narrow' | 'feed' | 'wide';
}) {
  const { colors } = useTheme();
  const wide = useWide();
  const inner = padded ? [styles.padded, wide && styles.paddedWide] : undefined;
  const maxWidth = !wide || width === 'narrow' ? NARROW_CONTENT_MAX : width === 'wide' ? WIDE_CONTENT_MAX : FEED_CONTENT_MAX;
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]} edges={['top']}>
      {scroll ? (
        <ScrollView ref={scrollRef} contentContainerStyle={[inner, styles.scrollContent]} keyboardShouldPersistTaps="handled">
          <View style={[styles.maxWidth, { maxWidth }]}>{children}</View>
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, inner]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

/**
 * A list that stays one column on phones and becomes `columns` columns on wide screens.
 * Items keep their own height, so an opened card does not stretch its neighbour.
 */
export function Grid({ children, columns = 2, gap = 16 }: { children: ReactNode; columns?: 2 | 3; gap?: number }) {
  const wide = useWide();
  const items = Children.toArray(children);
  if (!wide) return <View style={{ gap }}>{items}</View>;
  const width = columns === 3 ? '32.2%' : '49.2%';
  return (
    <View style={[styles.grid, { rowGap: gap }]}>
      {items.map((item, i) => <View key={i} style={{ width }}>{item}</View>)}
    </View>
  );
}

/** Renders the transparent ZeroShock mark/logo cleanly without a background box. */
export function BrandLogo({
  source,
  width,
  height,
}: {
  source: ImageSource;
  width: number;
  height: number;
  rounded?: number;
  padding?: number;
}) {
  return <Image source={source} style={{ width, height }} contentFit="contain" accessibilityLabel="ZeroShock" />;
}

/** Full-screen centered spinner matched to current Light/Dark appearance mode. */
export function LoadingScreen() {
  const { colors } = useTheme();
  const { t } = useT();
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={t('loading')}
      style={[
        styles.loadingScreen,
        { backgroundColor: colors.background },
        Platform.OS === 'web' && ({ minHeight: '100vh', backgroundColor: `var(--zs-bg, ${colors.background})` } as unknown as ViewStyle),
      ]}
    >
      <LoadingLogo size={96} />
    </View>
  );
}

/** Centered in-page loading animation for sections that fetch catalog or live results. */
export function LoadingBlock() {
  const { t } = useT();
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={t('loading')} style={styles.loadingBlock}>
      <LoadingLogo size={56} />
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors, shadow, isDark } = useTheme();
  return (
    <View style={[styles.card, shadow.card, { backgroundColor: colors.surface, borderWidth: isDark ? 1 : 0, borderColor: colors.borderSubtle }, style]}>
      {children}
    </View>
  );
}

export function H1({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return <Text style={[styles.h1, { color: colors.text }]} accessibilityRole="header">{children}</Text>;
}
export function H2({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return <Text style={[styles.h2, { color: colors.text }]} accessibilityRole="header">{children}</Text>;
}
export function Muted({ children, style }: { children: ReactNode; style?: object }) {
  const { colors } = useTheme();
  return <Text style={[styles.muted, { color: colors.textMuted }, style]}>{children}</Text>;
}

/** Shared round close control for modal headers, styled for the active appearance mode. */
export function ModalCloseButton({
  onPress,
  style,
  size = 40,
}: {
  onPress: () => void;
  style?: object;
  size?: number;
}) {
  const { t } = useT();
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('close')}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [
        { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
        style,
        pressed && { opacity: 0.72 },
      ]}
    >
      <Icon name="close" size={Math.round(size * 0.45)} color={colors.text} strokeWidth={2.2} />
    </Pressable>
  );
}

/** Centered empty state with a topic-matching muted icon, centered text, and optional lime action button. */
export function EmptyState({
  icon,
  message,
  actionLabel,
  onAction,
  card = true,
}: {
  icon: IconName;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  card?: boolean;
}) {
  const { colors, palette } = useTheme();
  const body = (
    <View style={styles.emptyWrap}>
      <Icon name={icon} size={32} color={colors.textMuted} strokeWidth={1.6} />
      <Text style={[styles.emptyText, { color: colors.textMuted }]}>{message}</Text>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          style={({ pressed }) => [
            styles.emptyBtn,
            { backgroundColor: palette.lime },
            pressed && { opacity: 0.85 },
          ]}
        >
          <Text style={styles.emptyBtnText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
  return card ? <Card style={styles.emptyCard}>{body}</Card> : body;
}

/** Universal price pill: local currency + the user's second currency. */
export function PricePill({ price, large }: { price: Price; large?: boolean }) {
  const { palette } = useTheme();
  const second = useSecondCurrency();
  useRates((s) => s.rates); // redraw when live rates arrive
  const { t } = useT();
  return (
    <View style={[styles.pill, { backgroundColor: palette.pricePillBg }, large && styles.pillLarge]}>
      <Text style={[styles.pillText, { color: palette.pricePillText }, large && { fontSize: 15 }]}>
        {priceLabel(price, second, t('free'))}
      </Text>
    </View>
  );
}

/** Credit the rate provider requires wherever its rates are shown. Hidden while sample rates are in use. */
export function RatesCredit() {
  const { palette } = useTheme();
  const live = useRates((s) => s.updatedAt > 0);
  if (!live) return null;
  return (
    <Pressable accessibilityRole="link" onPress={() => Linking.openURL('https://www.exchangerate-api.com')} hitSlop={8} style={{ alignSelf: 'center', paddingHorizontal: 8, paddingVertical: 2 }}>
      <Text style={[styles.credit, { color: palette.navMuted }]}>Rates By Exchange Rate API</Text>
    </Pressable>
  );
}

export function Badge({ label, bg, fg }: { label: string; bg: string; fg: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.badgeText, { color: fg }]}>{label}</Text>
    </View>
  );
}

/** Compact royal-blue checkmark icon for verified guides (no text clutter). */
export function VerifiedIcon({ label }: { label: string }) {
  const { palette } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={label}
      style={{
        width: 18,
        height: 18,
        borderRadius: 9,
        backgroundColor: palette.royalBlue,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name="check" size={11} color="#FFFFFF" strokeWidth={2.8} />
    </View>
  );
}

/** Compact royal-blue award icon for top-rated items (no text clutter). */
export function TopRatedIcon({ label }: { label: string }) {
  const { palette } = useTheme();
  return (
    <View accessible accessibilityLabel={label} style={{ alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="award" size={17} color={palette.royalBlue} strokeWidth={2.1} />
    </View>
  );
}

/** Distinct royal-blue pill that marks a verified ZeroShock local guide. */
export function GuideDistinctionBadge({ label, style }: { label: string; style?: StyleProp<ViewStyle> }) {
  const { palette } = useTheme();
  return (
    <View style={[styles.guideBadge, { backgroundColor: palette.royalBlue }, style]}>
      <Icon name="check" size={12} color="#FFFFFF" strokeWidth={2.8} />
      <Text style={styles.guideBadgeText}>{label}</Text>
    </View>
  );
}

export function PrimaryButton({ label, onPress, icon, disabled, tone = 'action' }: {
  label: string; onPress: () => void; icon?: IconName; disabled?: boolean; tone?: 'action' | 'brand' | 'dark';
}) {
  const { palette, isDark } = useTheme();
  const darkAction = isDark && tone !== 'brand';
  const bg = tone === 'brand' ? palette.royalBlue : darkAction ? palette.lime : '#17161B';
  const fg = darkAction ? '#17161B' : '#FFFFFF';
  const badgeBg = darkAction ? '#17161B' : palette.lime;
  const badgeIcon = darkAction ? palette.lime : '#17161B';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.primary,
        { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.88 : 1 },
      ]}
    >
      <Text style={[styles.primaryText, { color: fg }, darkAction && { fontWeight: '700' }]}>{label}</Text>
      {icon && (
        <View style={[styles.primaryIconBadge, { backgroundColor: badgeBg }]}>
          <Icon name={icon} size={16} color={badgeIcon} strokeWidth={2.1} />
        </View>
      )}
    </Pressable>
  );
}

/** Two- or three-way segmented control; the active option is a crisp elevated pill. */
export function Segmented<T extends string>({ options, value, onChange, tall, compact, tone }: {
  options: { value: T; label: string; sub?: string }[]; value: T; onChange: (v: T) => void; tall?: boolean;
  compact?: boolean; // smaller text, for four options on a phone
  tone?: 'lime'; // the selected option in the tab bar's lime, for switchers between whole pages
}) {
  const { colors, palette, shadow } = useTheme();
  const activeBg = tone === 'lime' ? palette.lime : colors.segmentActive;
  const activeText = tone === 'lime' ? '#17161B' : colors.segmentActiveText;
  return (
    <View style={[styles.segment, { backgroundColor: colors.segmentBg }]} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={({ pressed }) => [
              styles.segmentItem,
              (tall || compact) && { height: 50 },
              on && [{ backgroundColor: activeBg }, shadow.card],
              !on && pressed && { opacity: 0.72 },
            ]}
          >
            <Text numberOfLines={1} style={[styles.segmentText, { color: colors.textMuted }, compact && { fontSize: 12.5 }, on && { color: activeText, fontWeight: '700' }]}>
              {o.label}
            </Text>
            {o.sub ? (
              <Text style={[styles.segmentSub, { color: colors.textMuted }, on && { color: colors.segmentActiveSub }]}>
                {o.sub}
              </Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const { colors, palette, isDark, shadow } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        !isDark && !on && shadow.card,
        { backgroundColor: isDark ? '#0D0D12' : '#FFFFFF', borderWidth: isDark ? 1 : 0, borderColor: colors.borderSubtle },
        on && { backgroundColor: palette.lime, borderWidth: 0 },
        pressed && { opacity: 0.82 },
      ]}
    >
      {on && <Icon name="check" size={14} color="#17161B" strokeWidth={2.4} />}
      <Text style={[styles.chipText, { color: colors.textMuted }, on && { color: '#17161B', fontWeight: '700' }]}>{label}</Text>
    </Pressable>
  );
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  const { palette, shadow } = useTheme();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={[styles.track, { backgroundColor: value ? palette.oceanTeal : palette.navySoft, alignItems: value ? 'flex-end' : 'flex-start' }]}
    >
      <View style={[styles.knob, shadow.card]} />
    </Pressable>
  );
}

const flagDims = {
  sm: { width: 22, height: 15, fontSize: 13 },
  md: { width: 26, height: 18, fontSize: 15 },
  lg: { width: 28, height: 20, fontSize: 16 },
};

/** Renders a crisp rounded rectangular country flag with instant offline emoji underneath. */
export function CountryFlag({ code, size = 'md' }: { code: string; size?: 'sm' | 'md' | 'lg' }) {
  const { colors } = useTheme();
  const [failed, setFailed] = useState(false);
  const dim = flagDims[size];
  return (
    <View style={[styles.flagBox, { width: dim.width, height: dim.height, borderColor: colors.border, backgroundColor: colors.surfaceSubtle }]}>
      <Text style={{ fontSize: dim.fontSize, lineHeight: dim.height }}>{countryFlag(code)}</Text>
      {!failed && (
        <Image
          source={{ uri: countryFlagUrl(code) }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={120}
          accessibilityLabel={code}
          onError={() => setFailed(true)}
        />
      )}
    </View>
  );
}

export function CountryCode({ code, dark }: { code: string; dark?: boolean }) {
  const { colors, palette } = useTheme();
  return (
    <View style={styles.codeWrap}>
      <CountryFlag code={code} size="sm" />
      <View style={[styles.code, { backgroundColor: dark ? colors.actionFill : palette.border }]}>
        <Text style={[styles.codeText, { color: dark ? colors.onFill : colors.text }]}>{code}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  loadingScreen: { flex: 1, width: '100%', alignItems: 'center', justifyContent: 'center' },
  loadingBlock: { width: '100%', paddingVertical: 56, alignItems: 'center', justifyContent: 'center' },
  padded: { paddingHorizontal: 20, paddingTop: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start' },
  paddedWide: { paddingHorizontal: 32, paddingTop: 24 },
  scrollContent: { paddingBottom: 32, flexGrow: 1 },
  maxWidth: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: 16 },
  card: { borderRadius: 22, padding: 18, gap: 12 },
  h1: { fontSize: 27, lineHeight: 33, fontWeight: '600', letterSpacing: -0.6 },
  h2: { fontSize: 17, lineHeight: 23, fontWeight: '700', letterSpacing: -0.2 },
  muted: { fontSize: 13.5, lineHeight: 19 },
  pill: { alignSelf: 'flex-start', borderRadius: 9, paddingHorizontal: 9, paddingVertical: 4 },
  credit: { fontSize: 9 },
  pillLarge: { paddingHorizontal: 12, paddingVertical: 6 },
  pillText: { fontWeight: '600', fontSize: 12.5 },
  badge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
  badgeText: { fontSize: 11, fontWeight: '700' },
  guideBadge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  guideBadgeText: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '700' },
  primary: { height: 54, borderRadius: 27, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 18, position: 'relative' },
  primaryIconBadge: { position: 'absolute', right: 9, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  primaryText: { fontSize: 15, fontWeight: '600' },
  segment: { flexDirection: 'row', borderRadius: 16, padding: 4, gap: 4 },
  segmentItem: { flex: 1, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  segmentText: { fontSize: 13, fontWeight: '600' },
  segmentSub: { fontSize: 11, fontWeight: '500' },
  chip: { height: 36, paddingHorizontal: 13, borderRadius: 11, flexDirection: 'row', alignItems: 'center', gap: 6 },
  chipText: { fontSize: 13, fontWeight: '600' },
  emptyCard: { paddingVertical: 24, paddingHorizontal: 18 },
  emptyWrap: { alignItems: 'center', justifyContent: 'center', gap: 12, paddingVertical: 6 },
  emptyText: { fontSize: 13.5, lineHeight: 20, textAlign: 'center', maxWidth: 300 },
  emptyBtn: { height: 38, paddingHorizontal: 16, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  emptyBtnText: { color: '#17161B', fontSize: 13, fontWeight: '700' },
  track: { width: 52, height: 32, borderRadius: 16, padding: 3, justifyContent: 'center' },
  knob: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#fff' },
  codeWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  flagBox: { borderRadius: 4, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  code: { borderRadius: 4, paddingHorizontal: 5, paddingVertical: 2, minWidth: 28, alignItems: 'center' },
  codeText: { fontSize: 11, fontWeight: '700' },
});

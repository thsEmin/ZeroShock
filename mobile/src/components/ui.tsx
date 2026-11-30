import { useState, type ReactNode } from 'react';
import { Image, type ImageSource } from 'expo-image';
import { Pressable, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle, Linking } from 'react-native';
import { Text } from './AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { radius, useTheme } from '../theme';
import { useSecondCurrency } from '../state/useAppStore';
import { useRates } from '../state/useRates';
import { useT } from '../i18n';
import { countryFlag, countryFlagUrl } from '../data/countries';
import { priceLabel, type Price } from '../data/money';
import { Icon, type IconName } from './Icon';

export function Screen({ children, scroll = true, padded = true }: { children: ReactNode; scroll?: boolean; padded?: boolean }) {
  const { colors } = useTheme();
  const inner = padded ? styles.padded : undefined;
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]} edges={['top']}>
      {scroll ? (
        <ScrollView contentContainerStyle={[inner, styles.scrollContent]} keyboardShouldPersistTaps="handled">
          <View style={styles.maxWidth}>{children}</View>
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, inner]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

/** Renders the ZeroShock mark/logo with a subtle light badge in dark mode so dark strokes remain crisp. */
export function BrandLogo({
  source,
  width,
  height,
  rounded = 14,
  padding = 4,
}: {
  source: ImageSource;
  width: number;
  height: number;
  rounded?: number;
  padding?: number;
}) {
  const { isDark } = useTheme();
  return (
    <View
      style={
        isDark
          ? {
              backgroundColor: '#FFFFFF',
              borderRadius: rounded,
              padding,
              alignItems: 'center',
              justifyContent: 'center',
            }
          : undefined
      }
    >
      <Image source={source} style={{ width, height }} contentFit="contain" accessibilityLabel="ZeroShock" />
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors, shadow } = useTheme();
  return (
    <View style={[styles.card, shadow.card, { backgroundColor: colors.surface, borderColor: colors.border }, style]}>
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

export function PrimaryButton({ label, onPress, icon, disabled, tone = 'action' }: {
  label: string; onPress: () => void; icon?: IconName; disabled?: boolean; tone?: 'action' | 'brand' | 'dark';
}) {
  const { colors, palette } = useTheme();
  const bg = tone === 'action' ? colors.actionFill : tone === 'brand' ? colors.brandFill : colors.actionFill;
  const fg = tone === 'brand' ? palette.onAccent : colors.onFill;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.primary, { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.88 : 1 }]}
    >
      {icon && <Icon name={icon} size={20} color={fg} strokeWidth={2.2} />}
      <Text style={[styles.primaryText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

/** Two- or three-way segmented control; the active option is a high-contrast pill. */
export function Segmented<T extends string>({ options, value, onChange, tall, compact }: {
  options: { value: T; label: string; sub?: string }[]; value: T; onChange: (v: T) => void; tall?: boolean;
  compact?: boolean; // smaller text, for four options on a phone
}) {
  const { colors } = useTheme();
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
            style={[styles.segmentItem, (tall || compact) && { height: 52 }, on && { backgroundColor: colors.segmentActive }]}
          >
            <Text numberOfLines={1} style={[styles.segmentText, { color: colors.text }, compact && { fontSize: 12.5 }, on && { color: colors.segmentActiveText }]}>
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
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={[
        styles.chip,
        { borderColor: colors.border, backgroundColor: colors.surface },
        on && { backgroundColor: colors.actionFill, borderColor: colors.actionFill },
      ]}
    >
      {on && <Icon name="check" size={14} color={colors.onFill} strokeWidth={3} />}
      <Text style={[styles.chipText, { color: colors.text }, on && { color: colors.onFill, fontWeight: '700' }]}>{label}</Text>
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
  padded: { paddingHorizontal: 20, paddingTop: 12 },
  scrollContent: { paddingBottom: 32, flexGrow: 1 },
  maxWidth: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: 16 },
  card: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.lg, padding: 16, gap: 12 },
  h1: { fontSize: 28, fontWeight: '700', letterSpacing: -0.6 },
  h2: { fontSize: 18, fontWeight: '700', letterSpacing: -0.2 },
  muted: { fontSize: 13, lineHeight: 18 },
  pill: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 3 },
  credit: { fontSize: 9 },
  pillLarge: { paddingHorizontal: 12, paddingVertical: 6 },
  pillText: { fontWeight: '700', fontSize: 12.5 },
  badge: { borderRadius: 6, paddingHorizontal: 6, paddingVertical: 3, alignSelf: 'flex-start' },
  badgeText: { fontSize: 11, fontWeight: '800' },
  primary: { height: 50, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 16 },
  primaryText: { fontSize: 16, fontWeight: '700' },
  segment: { flexDirection: 'row', borderRadius: radius.pill, padding: 4, gap: 4 },
  segmentItem: { flex: 1, height: 40, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  segmentText: { fontSize: 14, fontWeight: '700' },
  segmentSub: { fontSize: 11.5, fontWeight: '500' },
  chip: { height: 38, paddingHorizontal: 16, borderRadius: radius.pill, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  chipText: { fontSize: 13.5, fontWeight: '600' },
  track: { width: 52, height: 32, borderRadius: 16, padding: 3, justifyContent: 'center' },
  knob: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#fff' },
  codeWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  flagBox: { borderRadius: 4, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  code: { borderRadius: 4, paddingHorizontal: 5, paddingVertical: 2, minWidth: 28, alignItems: 'center' },
  codeText: { fontSize: 11, fontWeight: '700' },
});

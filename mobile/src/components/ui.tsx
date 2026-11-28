import { type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, palette, radius, shadow } from '../theme';
import { useSecondCurrency } from '../state/useAppStore';
import { useT } from '../i18n';
import { priceLabel, type Price } from '../data/money';
import { Icon, type IconName } from './Icon';

export function Screen({ children, scroll = true, padded = true }: { children: ReactNode; scroll?: boolean; padded?: boolean }) {
  const inner = padded ? styles.padded : undefined;
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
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

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function H1({ children }: { children: ReactNode }) {
  return <Text style={styles.h1} accessibilityRole="header">{children}</Text>;
}
export function H2({ children }: { children: ReactNode }) {
  return <Text style={styles.h2} accessibilityRole="header">{children}</Text>;
}
export function Muted({ children, style }: { children: ReactNode; style?: object }) {
  return <Text style={[styles.muted, style]}>{children}</Text>;
}

/** Universal price pill: local currency + the user's second currency. */
export function PricePill({ price, large }: { price: Price; large?: boolean }) {
  const second = useSecondCurrency();
  const { t } = useT();
  return (
    <View style={[styles.pill, large && styles.pillLarge]}>
      <Text style={[styles.pillText, large && { fontSize: 15 }]}>{priceLabel(price, second, t('free'))}</Text>
    </View>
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
  const bg = tone === 'action' ? colors.actionFill : tone === 'brand' ? colors.brandFill : palette.midnightNavy;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.primary, { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.88 : 1 }]}
    >
      {icon && <Icon name={icon} size={20} color="#fff" strokeWidth={2.2} />}
      <Text style={styles.primaryText}>{label}</Text>
    </Pressable>
  );
}

/** Two- or three-way segmented control; the active option is teal (white text on the darker teal). */
export function Segmented<T extends string>({ options, value, onChange, tall }: {
  options: { value: T; label: string; sub?: string }[]; value: T; onChange: (v: T) => void; tall?: boolean;
}) {
  return (
    <View style={styles.segment} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={[styles.segmentItem, tall && { height: 52 }, on && { backgroundColor: colors.brandFill }]}
          >
            <Text style={[styles.segmentText, on && { color: '#fff' }]}>{o.label}</Text>
            {o.sub ? <Text style={[styles.segmentSub, on && { color: '#E2E8F0' }]}>{o.sub}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={[styles.chip, on && { backgroundColor: palette.tealTint, borderColor: palette.oceanTeal, borderWidth: 1.5 }]}
    >
      {on && <Icon name="check" size={14} color={palette.tealStrong} strokeWidth={3} />}
      <Text style={[styles.chipText, on && { color: palette.tealStrong, fontWeight: '700' }]}>{label}</Text>
    </Pressable>
  );
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={[styles.track, { backgroundColor: value ? palette.oceanTeal : '#CBD5E1', alignItems: value ? 'flex-end' : 'flex-start' }]}
    >
      <View style={styles.knob} />
    </Pressable>
  );
}

export function CountryCode({ code, dark }: { code: string; dark?: boolean }) {
  return (
    <View style={[styles.code, { backgroundColor: dark ? palette.midnightNavy : palette.border }]}>
      <Text style={[styles.codeText, { color: dark ? '#fff' : palette.midnightNavy }]}>{code}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  padded: { paddingHorizontal: 20, paddingTop: 12 },
  scrollContent: { paddingBottom: 32, flexGrow: 1 },
  maxWidth: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: 16 },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, padding: 16, gap: 12, ...shadow.card },
  h1: { fontSize: 26, fontWeight: '800', color: colors.text, letterSpacing: -0.5 },
  h2: { fontSize: 17, fontWeight: '700', color: colors.text },
  muted: { fontSize: 13, color: colors.textMuted, lineHeight: 18 },
  pill: { alignSelf: 'flex-start', backgroundColor: palette.pricePillBg, borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 3 },
  pillLarge: { paddingHorizontal: 12, paddingVertical: 6 },
  pillText: { color: palette.pricePillText, fontWeight: '700', fontSize: 12.5 },
  badge: { borderRadius: 6, paddingHorizontal: 6, paddingVertical: 3, alignSelf: 'flex-start' },
  badgeText: { fontSize: 11, fontWeight: '800' },
  primary: { height: 52, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 16 },
  primaryText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  segment: { flexDirection: 'row', backgroundColor: palette.border, borderRadius: 12, padding: 4, gap: 4 },
  segmentItem: { flex: 1, height: 40, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  segmentText: { fontSize: 14, fontWeight: '700', color: colors.text },
  segmentSub: { fontSize: 11.5, fontWeight: '500', color: colors.textMuted },
  chip: { height: 38, paddingHorizontal: 14, borderRadius: 19, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', gap: 6 },
  chipText: { fontSize: 13.5, fontWeight: '600', color: colors.text },
  track: { width: 52, height: 32, borderRadius: 16, padding: 3, justifyContent: 'center' },
  knob: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#fff', ...shadow.card },
  code: { borderRadius: 4, paddingHorizontal: 5, paddingVertical: 2, minWidth: 30, alignItems: 'center' },
  codeText: { fontSize: 11, fontWeight: '700' },
});

// "View as Brochure" entry point for the Culture screen: a compact pill that opens the tri-fold
// brochure viewer for the selected origin → destination pair. Sits in the scroll content, so it
// never overlaps the floating guide or the tab bar.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Text } from './AppText';
import { BrochureModal } from './BrochureModal';
import { bt } from '../i18n/brochure';
import { useT } from '../i18n';
import { useAppStore } from '../state/useAppStore';
import { useTheme } from '../theme';

export function BrochureLauncher() {
  const { lang } = useT();
  const { colors, palette } = useTheme();
  const home = useAppStore((s) => s.homeIso2);
  const dest = useAppStore((s) => s.destIso2);
  const [open, setOpen] = useState(false);
  const label = bt(lang, 'launch');
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={bt(lang, 'launchHint')}
        testID="view-as-brochure"
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.pill,
          { borderColor: palette.tealTintBorder, backgroundColor: palette.lavenderSoft },
          pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] },
        ]}
      >
        <View style={[styles.badge, { backgroundColor: palette.royalBlue }]}>
          <TriFoldGlyph color="#FFFFFF" />
        </View>
        <Text style={[styles.label, { color: colors.text }]} numberOfLines={1}>{label}</Text>
        <Chevron color={palette.tealStrong} />
      </Pressable>
      {open && <BrochureModal visible={open} onClose={() => setOpen(false)} home={home} dest={dest} lang={lang} />}
    </View>
  );
}

/** Small "opens something" arrow at the end of the pill. */
function Chevron({ color }: { color: string }) {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
      <Path d="M9 6l6 6-6 6" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** A folded three-panel leaflet. */
function TriFoldGlyph({ color }: { color: string }) {
  return (
    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
      <Path d="M3 5.5l6-2 6 2 6-2v15l-6 2-6-2-6 2v-15zM9 3.5v15M15 5.5v15" stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'flex-end' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 5, paddingRight: 12, paddingVertical: 5, borderRadius: 999, borderWidth: 1 },
  badge: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 13, fontWeight: '700' },
});

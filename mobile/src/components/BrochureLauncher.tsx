// "View as Brochure" entry point for the Culture screen: a see-through pill floating at the
// bottom-left, mirroring the floating guide on the right. It opens the tri-fold brochure viewer for
// the selected origin → destination pair. Anchored to the Culture screen itself (not the window), so
// it only shows there, even while other tabs are preloaded.
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Text } from './AppText';
import { BrochureModal } from './BrochureModal';
import { bt } from '../i18n/brochure';
import { useT } from '../i18n';
import { useAppStore } from '../state/useAppStore';
import { useTheme } from '../theme';

export function BrochureLauncher() {
  const { lang } = useT();
  const { colors, palette, isDark } = useTheme();
  const home = useAppStore((s) => s.homeIso2);
  const dest = useAppStore((s) => s.destIso2);
  const [open, setOpen] = useState(false);
  const label = bt(lang, 'launch');
  return (
    <View pointerEvents="box-none" style={styles.anchor}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={bt(lang, 'launchHint')}
        testID="view-as-brochure"
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.pill,
          {
            borderColor: isDark ? 'rgba(45,43,89,0.8)' : 'rgba(197,195,247,0.8)',
            backgroundColor: isDark ? 'rgba(23,22,48,0.62)' : 'rgba(239,239,253,0.62)',
            shadowOpacity: isDark ? 0.24 : 0.08,
          },
          Platform.OS === 'web' && ({ backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' } as object),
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
  // Same height above the tab bar as the floating guide on the right.
  anchor: { position: 'absolute', left: 16, bottom: 8, zIndex: 80 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 7,
    paddingRight: 13,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    shadowColor: '#000',
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  badge: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 13, fontWeight: '700' },
});

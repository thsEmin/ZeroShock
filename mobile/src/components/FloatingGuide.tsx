import { Image } from 'expo-image';
import { router, usePathname } from 'expo-router';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './AppText';
import { useT } from '../i18n';
import { useSession } from '../lib/session';
import { useAppStore } from '../state/useAppStore';
import { useTheme } from '../theme';

const GUIDE_AVATAR = require('../../assets/guide-avatar.png');
const TAB_ROUTES = new Set(['/', '/index', '/culture', '/explore', '/route', '/profile']);
const HIDDEN_PREFIXES = [
  '/guide',
  '/guide-profile',
  '/guide-chat',
  '/login',
  '/onboarding',
  '/confirm',
  '/forgot',
  '/reset',
  '/danger-zone',
  '/terms',
  '/privacy',
];

/** Floating Bələdçi island anchored at the bottom-right corner across app screens. */
export function FloatingGuide() {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { session } = useSession();
  const hydrated = useAppStore((s) => s.hydrated);
  const guest = useAppStore((s) => s.guest);
  const onboarded = useAppStore((s) => s.onboarded);
  const { colors, palette, isDark } = useTheme();
  const { t } = useT();

  if (!hydrated || (!session && !guest) || !onboarded) return null;
  const normalized = pathname || '/';
  if (HIDDEN_PREFIXES.some((prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`))) {
    return null;
  }

  const isTabRoute = TAB_ROUTES.has(normalized);
  const bottom = (isTabRoute ? 76 : 22) + insets.bottom;
  const bg = isDark ? '#171630' : '#17161B';
  const borderColor = isDark ? palette.tealTintBorder : 'rgba(255,255,255,0.14)';

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.anchor,
        { bottom },
        Platform.OS === 'web' && ({ position: 'fixed' } as unknown as object),
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('guideTitle')}
        onPress={() => router.push('/guide')}
        style={({ pressed }) => [
          styles.island,
          { backgroundColor: bg, borderColor },
          pressed && { opacity: 0.9, transform: [{ scale: 0.97 }] },
        ]}
      >
        <View style={styles.avatarWrap}>
          <Image
            source={GUIDE_AVATAR}
            style={[styles.avatar, { backgroundColor: colors.surfaceSubtle }]}
            contentFit="cover"
          />
          <View style={[styles.liveDot, { backgroundColor: palette.lime, borderColor: bg }]} />
        </View>
        <View style={styles.textWrap}>
          <Text style={styles.label}>{t('guideTitle')}</Text>
          <Text style={styles.subLabel}>AI · Live</Text>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  anchor: {
    position: 'absolute',
    right: 16,
    zIndex: 90,
  },
  island: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 7,
    paddingRight: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.24,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  liveDot: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: 11,
    height: 11,
    borderRadius: 6,
    borderWidth: 2,
  },
  textWrap: {
    gap: 1,
  },
  label: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  subLabel: {
    color: '#D2FC59',
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});

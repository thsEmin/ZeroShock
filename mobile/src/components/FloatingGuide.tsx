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
const TAB_ROUTES = new Set(['/', '/index', '/culture', '/explore', '/route', '/community', '/profile']);
const HIDDEN_PREFIXES = [
  '/guide',
  '/guide-profile',
  '/guide-chat',
  '/messages',
  '/dm',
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
  const routeGuideOpen = useAppStore((s) => s.routeGuideOpen);
  const setRouteGuideOpen = useAppStore((s) => s.setRouteGuideOpen);
  const { colors, palette, isDark } = useTheme();
  const { t } = useT();

  if (!hydrated || (!session && !guest) || !onboarded) return null;
  const normalized = pathname || '/';
  if (normalized === '/route' && routeGuideOpen) return null;
  if (HIDDEN_PREFIXES.some((prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`))) {
    return null;
  }

  const isTabRoute = TAB_ROUTES.has(normalized);
  const bottom = (isTabRoute ? 76 : 22) + insets.bottom;
  const bg = isDark ? '#171630' : colors.surface;
  const borderColor = isDark ? palette.tealTintBorder : colors.border;
  const labelColor = isDark ? '#FFFFFF' : colors.text;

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
        onPress={() => {
          if (normalized === '/route') setRouteGuideOpen(true);
          else router.push('/guide');
        }}
        style={({ pressed }) => [
          styles.island,
          { backgroundColor: bg, borderColor, shadowOpacity: isDark ? 0.28 : 0.1 },
          pressed && { opacity: 0.9, transform: [{ scale: 0.97 }] },
        ]}
      >
        <View style={styles.avatarWrap}>
          <View style={[styles.avatarCircle, { backgroundColor: palette.royalBlue }]}>
            <Image
              source={GUIDE_AVATAR}
              style={styles.avatar}
              contentFit="contain"
            />
          </View>
          <View style={[styles.liveDot, { backgroundColor: isDark ? palette.lime : '#22C55E', borderColor: bg }]} />
        </View>
        <Text style={[styles.label, { color: labelColor }]}>{t('guideTitle')}</Text>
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
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatarCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 26,
    height: 26,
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
  label: {
    fontSize: 13.5,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
});

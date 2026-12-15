import { useEffect, useState } from 'react';
import { usePathname } from 'expo-router';
import { Animated, Easing, Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './AppText';
import { GuideBotLogo } from './GuideBotLogo';
import { Icon } from './Icon';
import { useT } from '../i18n';
import { useSession } from '../lib/session';
import { useGuideNudge, type ShownNudge } from '../lib/useGuideNudge';
import { useAppStore } from '../state/useAppStore';
import { useTheme } from '../theme';
import { useWide } from '../lib/layout';

const TAB_ROUTES = new Set(['/', '/index', '/explore', '/route', '/community', '/profile']);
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

const useNative = Platform.OS !== 'web';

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
  const guideDrawerOpen = useAppStore((s) => s.guideDrawerOpen);
  const openGuideDrawer = useAppStore((s) => s.openGuideDrawer);
  const { colors, palette, isDark } = useTheme();
  const { t } = useT();
  const [islandWidth, setIslandWidth] = useState(0);

  const normalized = pathname || '/';
  const wide = useWide();
  const visible =
    hydrated &&
    (!!session || guest) &&
    onboarded &&
    !(normalized === '/route' && routeGuideOpen) &&
    !guideDrawerOpen &&
    !HIDDEN_PREFIXES.some((prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`));

  const { nudge, accept, dismiss, clear } = useGuideNudge(visible, normalized);

  // The guide waves when it has something to say.
  const [wave] = useState(() => new Animated.Value(0));
  const shownAt = nudge?.shownAt;
  useEffect(() => {
    if (!shownAt) return;
    wave.setValue(0);
    Animated.sequence([
      Animated.timing(wave, { toValue: 1, duration: 120, easing: Easing.out(Easing.quad), useNativeDriver: useNative }),
      Animated.timing(wave, { toValue: -1, duration: 160, useNativeDriver: useNative }),
      Animated.timing(wave, { toValue: 1, duration: 160, useNativeDriver: useNative }),
      Animated.timing(wave, { toValue: 0, duration: 120, useNativeDriver: useNative }),
    ]).start();
  }, [shownAt, wave]);

  if (!visible) return null;

  const isTabRoute = TAB_ROUTES.has(normalized);
  // Desktop has a side rail instead of the bottom tab bar, so only the Route panel's button needs clearing.
  const bottom = (wide ? (normalized === '/route' ? 104 : 22) : isTabRoute ? 76 : 22) + insets.bottom;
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
      {nudge && (
        <NudgeBubble
          key={`${nudge.key}-${nudge.shownAt}`}
          nudge={nudge}
          onAccept={accept}
          onDismiss={dismiss}
          // Point the tail at the bot's head (avatar sits 7px in from the island's left edge).
          tailRight={islandWidth ? Math.max(16, islandWidth - 7 - 17 - 7) : 28}
        />
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('guideTitle')}
        onLayout={(e) => setIslandWidth(e.nativeEvent.layout.width)}
        onPress={() => {
          clear();
          if (normalized === '/route') setRouteGuideOpen(true);
          else openGuideDrawer();
        }}
        style={({ pressed }) => [
          styles.island,
          { backgroundColor: bg, borderColor, shadowOpacity: isDark ? 0.28 : 0.1 },
          pressed && { opacity: 0.9, transform: [{ scale: 0.97 }] },
        ]}
      >
        <Animated.View
          style={[
            styles.avatarWrap,
            { transform: [{ rotate: wave.interpolate({ inputRange: [-1, 1], outputRange: ['-12deg', '12deg'] }) }] },
          ]}
        >
          <GuideBotLogo size={34} />
          <View style={[styles.liveDot, { backgroundColor: isDark ? palette.lime : '#22C55E', borderColor: bg }]} />
        </Animated.View>
        <Text style={[styles.label, { color: labelColor }]}>{t('guideTitle')}</Text>
      </Pressable>
    </View>
  );
}

/** Speech bubble above the guide's head: a short tip, an action chip and a close button. */
function NudgeBubble({
  nudge,
  onAccept,
  onDismiss,
  tailRight,
}: {
  nudge: ShownNudge;
  onAccept: () => void;
  onDismiss: () => void;
  tailRight: number;
}) {
  const { colors, palette, isDark } = useTheme();
  const { t } = useT();
  const { width } = useWindowDimensions();
  const [appear] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.spring(appear, { toValue: 1, friction: 7, tension: 90, useNativeDriver: useNative }).start();
  }, [appear]);

  const bg = isDark ? '#22204A' : colors.surface;
  const border = isDark ? palette.tealTintBorder : colors.border;
  const bubbleWidth = Math.min(280, width - 32);

  return (
    <Animated.View
      style={[
        styles.bubbleWrap,
        { width: bubbleWidth },
        {
          opacity: appear,
          transform: [
            { translateY: appear.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
            { scale: appear.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) },
          ],
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${nudge.text} ${nudge.cta}`}
        onPress={onAccept}
        style={({ pressed }) => [
          styles.bubble,
          { backgroundColor: bg, borderColor: border, shadowOpacity: isDark ? 0.3 : 0.12 },
          pressed && { opacity: 0.92 },
        ]}
      >
        <Text style={[styles.bubbleText, { color: colors.text }]}>{nudge.text}</Text>
        <View style={[styles.cta, { backgroundColor: palette.accentFill }]}>
          <Text style={[styles.ctaText, { color: palette.onAccent }]}>{nudge.cta}</Text>
          <Icon name="arrowRight" size={13} color={palette.onAccent} strokeWidth={2.2} />
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('close')}
        hitSlop={10}
        onPress={onDismiss}
        style={({ pressed }) => [
          styles.close,
          { backgroundColor: isDark ? '#2E2B5E' : colors.surfaceSubtle, borderColor: border },
          pressed && { opacity: 0.7 },
        ]}
      >
        <Icon name="close" size={11} color={colors.textMuted} strokeWidth={2.4} />
      </Pressable>
      <View style={[styles.tail, { right: tailRight, backgroundColor: bg, borderColor: border }]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  anchor: {
    position: 'absolute',
    right: 16,
    zIndex: 90,
    alignItems: 'flex-end',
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
  bubbleWrap: {
    marginBottom: 12,
  },
  bubble: {
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 12,
    paddingLeft: 14,
    paddingRight: 30,
    gap: 10,
    shadowColor: '#000',
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 9,
  },
  bubbleText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  cta: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  ctaText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  close: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
  },
  tail: {
    position: 'absolute',
    bottom: -6,
    width: 12,
    height: 12,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    transform: [{ rotate: '45deg' }],
    elevation: 9,
  },
});

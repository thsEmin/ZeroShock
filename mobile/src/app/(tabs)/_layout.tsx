import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View, type ColorValue } from 'react-native';
import { Redirect, router, Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '../../components/Icon';
import { OfflineBanner } from '../../components/OfflineBanner';
import { UsernameGate } from '../../components/UsernameGate';
import { LoadingScreen } from '../../components/ui';
import { prefetchCommunityFeed } from '../../lib/communitySync';
import { useProfileSync } from '../../lib/profileSync';
import { registerForPush, usePushTaps } from '../../lib/push';
import { useT } from '../../i18n';
import { refreshRates } from '../../lib/rates';
import { useSession } from '../../lib/session';
import { useSocialSync } from '../../lib/social';
import { useVisitSync } from '../../lib/visitSync';
import { useAppStore } from '../../state/useAppStore';
import { fontFamily, useTheme } from '../../theme';

/** Tabs built in the background, busiest first: Route waits on map images, Community on feed photos. */
const PRELOAD_TABS = ['/route', '/community', '/explore', '/profile'] as const;
const PRELOAD_START_MS = 1200;
const PRELOAD_GAP_MS = 400;

const tab = (icon: IconName) => {
  function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    const { palette } = useTheme();
    return (
      <View style={focused ? [styles.activePill, { backgroundColor: palette.lime }] : undefined}>
        <Icon name={icon} size={20} color={focused ? '#17161B' : String(color)} strokeWidth={focused ? 2 : 1.7} />
      </View>
    );
  }
  return TabIcon;
};

export default function TabsLayout() {
  const { t } = useT();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  // Five tabs share the width, so labels shrink on phones to keep the longest whole.
  const { width } = useWindowDimensions();
  const labelSize = Math.min(10.5, width / 40);
  // Wide screens put each label beside its icon; only labels under the icon get the extra width.
  const beside = width >= 768;
  const { session, loading } = useSession();
  const hydrated = useAppStore((s) => s.hydrated);
  const guest = useAppStore((s) => s.guest);
  const onboarded = useAppStore((s) => s.onboarded);
  useProfileSync(session);
  useSocialSync(session);
  useVisitSync(session);
  useEffect(() => { void refreshRates(); }, []);
  // Loads the Community feed after the first screen is up, so that tab opens with posts already there.
  const feedUserId = session?.user.id;
  useEffect(() => {
    if (loading) return;
    const timer = setTimeout(() => prefetchCommunityFeed(feedUserId), 1500);
    return () => clearTimeout(timer);
  }, [loading, feedUserId]);
  // Builds the other tabs in the background after the first screen is up, one at a time,
  // so the first tap on each opens at once instead of downloading and building it then.
  const ready = !loading && hydrated && (!!session || guest) && onboarded;
  useEffect(() => {
    if (!ready) return;
    const timers = PRELOAD_TABS.map((href, i) =>
      setTimeout(() => {
        try { router.prefetch(href); } catch { /* the tab still loads on tap */ }
      }, PRELOAD_START_MS + i * PRELOAD_GAP_MS),
    );
    return () => timers.forEach(clearTimeout);
  }, [ready]);
  // Alerts are sent to signed-in people only, so that is when permission is asked.
  const userId = session?.user.id;
  useEffect(() => { if (userId && onboarded) void registerForPush(); }, [userId, onboarded]);
  usePushTaps();

  if (loading || !hydrated) {
    return <LoadingScreen />;
  }
  if (!session && !guest) return <Redirect href="/login" />;
  if (!onboarded) return <Redirect href="/onboarding" />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <OfflineBanner />
      <UsernameGate />
      <Tabs
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: colors.background },
          tabBarActiveTintColor: colors.navActive,
          tabBarInactiveTintColor: colors.navInactive,
          tabBarStyle: {
            backgroundColor: colors.navBar,
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: colors.borderSubtle,
            // Room for the icon pill (28), the label line (15) and the item's own padding (10).
            height: 68 + insets.bottom,
            paddingTop: 6,
            paddingBottom: Math.max(insets.bottom, 6),
          },
          tabBarLabelPosition: beside ? 'beside-icon' : 'below-icon',
          tabBarLabelStyle: [
            { fontSize: labelSize, lineHeight: 15, fontFamily: fontFamily.semibold, letterSpacing: -0.2 },
            !beside && styles.labelBelow,
          ],
          tabBarItemStyle: { paddingHorizontal: 0 },
        }}
      >
        <Tabs.Screen name="index" options={{ title: t('tabHome'), tabBarIcon: tab('home') }} />
        <Tabs.Screen name="explore" options={{ title: t('tabExplore'), tabBarIcon: tab('compass') }} />
        <Tabs.Screen name="route" options={{ title: t('tabRoute'), tabBarIcon: tab('route') }} />
        <Tabs.Screen name="community" options={{ title: t('tabCommunity'), tabBarIcon: tab('users') }} />
        <Tabs.Screen name="profile" options={{ title: t('tabProfile'), tabBarIcon: tab('user') }} />
      </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  activePill: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  labelBelow: { alignSelf: 'stretch', textAlign: 'center', marginHorizontal: -5, maxWidth: '125%' },
});

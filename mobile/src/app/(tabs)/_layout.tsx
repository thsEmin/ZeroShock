import { useEffect } from 'react';
import { StyleSheet, View, type ColorValue } from 'react-native';
import { Redirect, Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '../../components/Icon';
import { OfflineBanner } from '../../components/OfflineBanner';
import { UsernameGate } from '../../components/UsernameGate';
import { LoadingScreen } from '../../components/ui';
import { useProfileSync } from '../../lib/profileSync';
import { registerForPush, usePushTaps } from '../../lib/push';
import { useT } from '../../i18n';
import { refreshRates } from '../../lib/rates';
import { useSession } from '../../lib/session';
import { useSocialSync } from '../../lib/social';
import { useVisitSync } from '../../lib/visitSync';
import { useAppStore } from '../../state/useAppStore';
import { fontFamily, useTheme } from '../../theme';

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
  const { session, loading } = useSession();
  const hydrated = useAppStore((s) => s.hydrated);
  const guest = useAppStore((s) => s.guest);
  const onboarded = useAppStore((s) => s.onboarded);
  useProfileSync(session);
  useSocialSync(session);
  useVisitSync(session);
  useEffect(() => { void refreshRates(); }, []);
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
            height: 64 + insets.bottom,
            paddingTop: 8,
            paddingBottom: Math.max(insets.bottom, 8),
          },
          tabBarLabelStyle: { fontSize: 10.5, fontFamily: fontFamily.semibold, letterSpacing: -0.1 },
          tabBarItemStyle: { paddingHorizontal: 0 },
        }}
      >
        <Tabs.Screen name="index" options={{ title: t('tabHome'), tabBarIcon: tab('home') }} />
        <Tabs.Screen name="culture" options={{ title: t('tabCulture'), tabBarIcon: tab('globe') }} />
        <Tabs.Screen name="community" options={{ title: t('tabCommunity'), tabBarIcon: tab('users') }} />
        <Tabs.Screen name="explore" options={{ title: t('tabExplore'), tabBarIcon: tab('compass') }} />
        <Tabs.Screen name="route" options={{ title: t('tabRoute'), tabBarIcon: tab('route') }} />
        <Tabs.Screen name="profile" options={{ title: t('tabProfile'), tabBarIcon: tab('user') }} />
      </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  activePill: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
});

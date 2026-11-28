import { ActivityIndicator, View, type ColorValue } from 'react-native';
import { Redirect, Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '../../components/Icon';
import { OfflineBanner } from '../../components/OfflineBanner';
import { useProfileSync } from '../../lib/profileSync';
import { useT } from '../../i18n';
import { useSession } from '../../lib/session';
import { useAppStore } from '../../state/useAppStore';
import { colors, palette } from '../../theme';

const tab = (icon: IconName) => {
  function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    return <Icon name={icon} size={22} color={String(color)} strokeWidth={focused ? 2.1 : 1.8} />;
  }
  return TabIcon;
};

export default function TabsLayout() {
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const { session, loading } = useSession();
  const hydrated = useAppStore((s) => s.hydrated);
  const guest = useAppStore((s) => s.guest);
  const onboarded = useAppStore((s) => s.onboarded);
  useProfileSync(session);

  if (loading || !hydrated) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator color={palette.oceanTeal} />
      </View>
    );
  }
  if (!session && !guest) return <Redirect href="/login" />;
  if (!onboarded) return <Redirect href="/onboarding" />;

  return (
    <View style={{ flex: 1 }}>
    <OfflineBanner />
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.navActive,
        tabBarInactiveTintColor: colors.navInactive,
        tabBarStyle: {
          backgroundColor: colors.navBar,
          borderTopWidth: 0,
          height: 62 + insets.bottom,
          paddingTop: 6,
          paddingBottom: Math.max(insets.bottom, 8),
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '600', letterSpacing: -0.2 },
        tabBarItemStyle: { paddingHorizontal: 0 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('tabHome'), tabBarIcon: tab('home') }} />
      <Tabs.Screen name="culture" options={{ title: t('tabCulture'), tabBarIcon: tab('globe') }} />
      <Tabs.Screen name="explore" options={{ title: t('tabExplore'), tabBarIcon: tab('compass') }} />
      <Tabs.Screen name="route" options={{ title: t('tabRoute'), tabBarIcon: tab('route') }} />
      <Tabs.Screen name="guide" options={{ title: t('tabGuide'), tabBarIcon: tab('chat') }} />
      <Tabs.Screen name="profile" options={{ title: t('tabProfile'), tabBarIcon: tab('user') }} />
    </Tabs>
    </View>
  );
}

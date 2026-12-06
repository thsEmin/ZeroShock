import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  Montserrat_400Regular,
  Montserrat_500Medium,
  Montserrat_600SemiBold,
  Montserrat_700Bold,
  Montserrat_800ExtraBold,
} from '@expo-google-fonts/montserrat';
import { AppDialogHost } from '../components/AppDialog';
import { FloatingGuide } from '../components/FloatingGuide';
import { GuideDrawer } from '../components/GuideDrawer';
import { GuestPromptHost } from '../components/GuestAuth';
import { LoadingScreen } from '../components/ui';
import { activityTouchHandlers } from '../lib/guideActivity';
import { useVisitTracker } from '../lib/visits';
import { useTheme } from '../theme';
import { useAppStore } from '../state/useAppStore';
import '../global.css';

export default function RootLayout() {
  const { colors, isDark } = useTheme();
  const language = useAppStore((s) => s.language);
  useVisitTracker();
  const [fontsLoaded, fontError] = useFonts({
    Montserrat_400Regular,
    Montserrat_500Medium,
    Montserrat_600SemiBold,
    Montserrat_700Bold,
    Montserrat_800ExtraBold,
  });

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
    document.documentElement.setAttribute('data-zs-theme', isDark ? 'dark' : 'light');
    document.documentElement.style.setProperty('--zs-bg', colors.background);
    document.documentElement.style.backgroundColor = colors.background;
    document.body.style.backgroundColor = colors.background;
    const root = document.getElementById('root');
    if (root) root.style.backgroundColor = colors.background;
  }, [isDark, colors.background]);

  // +html.tsx starts every page as lang="az". Keep it in step with the app language: browsers use it
  // for uppercase text ("az" turns "i" into "İ") and screen readers use it to pick a voice.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.documentElement.lang = language;
  }, [language]);

  // Wait for the typeface so text doesn't flash in the system font; fall back if loading fails.
  if (!fontsLoaded && !fontError) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <LoadingScreen />
      </View>
    );
  }

  return (
    // Touches bubble up to here, so the floating guide can tell when someone is stuck (see guideActivity.ts).
    <View style={{ flex: 1, backgroundColor: colors.background }} {...activityTouchHandlers}>
      <SafeAreaProvider style={{ flex: 1, backgroundColor: colors.background }}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
            animation: 'fade',
          }}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="login" />
          <Stack.Screen name="route-result" />
          <Stack.Screen name="onboarding" />
          <Stack.Screen name="forgot" />
          <Stack.Screen name="reset" />
          <Stack.Screen name="confirm" />
          <Stack.Screen name="saved" />
          <Stack.Screen name="navigate" />
          <Stack.Screen name="terms" />
          <Stack.Screen name="privacy" />
          <Stack.Screen name="danger-zone" />
          <Stack.Screen name="guide" />
          <Stack.Screen name="guide-profile" />
          <Stack.Screen name="guide-chat" />
          <Stack.Screen name="u" />
          <Stack.Screen name="user-posts" />
          <Stack.Screen name="badges" />
          <Stack.Screen name="passport" />
          <Stack.Screen name="discover" />
          <Stack.Screen name="preferences" />
          <Stack.Screen name="flight-alerts" />
          <Stack.Screen name="messages" />
          <Stack.Screen name="dm" />
          <Stack.Screen name="community-notifications" />
        </Stack>
        <FloatingGuide />
        <GuideDrawer />
        <AppDialogHost />
        <GuestPromptHost />
      </SafeAreaProvider>
    </View>
  );
}

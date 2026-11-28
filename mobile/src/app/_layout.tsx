import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { colors } from '../theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="login" />
        <Stack.Screen name="route-result" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="forgot" />
        <Stack.Screen name="saved" />
        <Stack.Screen name="navigate" />
      </Stack>
    </SafeAreaProvider>
  );
}

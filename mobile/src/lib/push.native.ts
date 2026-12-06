import { useEffect } from 'react';
import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { router } from 'expo-router';
import { supabase } from './supabase';

// Expo Go has no remote notifications on Android, and importing the module there fails, so it is loaded on demand.
const available = Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;
const load = () => import('expo-notifications');

let token: string | null = null;

/** Asks for permission and saves this phone's push token for the signed-in person. */
export async function registerForPush(): Promise<void> {
  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!supabase || !available || !projectId) return;
  try {
    const N = await load();
    N.setNotificationHandler({
      handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
    });
    // Android 13+ only asks for permission once a channel exists.
    if (Platform.OS === 'android') await N.setNotificationChannelAsync('trips', { name: 'ZeroShock', importance: N.AndroidImportance.HIGH });
    let { status } = await N.getPermissionsAsync();
    if (status !== 'granted') ({ status } = await N.requestPermissionsAsync());
    if (status !== 'granted') return;
    const fresh = (await N.getExpoPushTokenAsync({ projectId })).data;
    const { error } = await supabase.rpc('save_push_token', { p_token: fresh });
    if (error) throw new Error(error.message);
    token = fresh;
  } catch (err) {
    console.warn('Push notifications are off:', err instanceof Error ? err.message : err);
  }
}

/** Stops alerts to this phone; call before signing out. */
export async function forgetPushToken(): Promise<void> {
  if (!supabase || !token) return;
  await supabase.rpc('drop_push_token', { p_token: token });
  token = null;
}

/** Opens the screen a tapped notification points to. */
export function usePushTaps(): void {
  useEffect(() => {
    if (!available) return;
    let cancelled = false;
    let remove: (() => void) | undefined;
    // '/culture' was a tab of its own; it now lives in the Explore tab.
    const open = (url: unknown) => {
      if (url === '/culture') router.navigate('/explore?view=culture');
      else if (url === '/profile') router.navigate(url);
    };
    load().then(async (N) => {
      if (cancelled) return;
      const sub = N.addNotificationResponseReceivedListener((r) => open(r.notification.request.content.data?.url));
      remove = () => sub.remove();
      const last = await N.getLastNotificationResponseAsync(); // the tap that started the app
      if (cancelled || !last) return;
      await N.clearLastNotificationResponseAsync();
      open(last.notification.request.content.data?.url);
    }).catch(() => {});
    return () => { cancelled = true; remove?.(); };
  }, []);
}

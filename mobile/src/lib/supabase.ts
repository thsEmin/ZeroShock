import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

// Web pages are pre-rendered in Node, where supabase-js would start a refresh timer that never stops and
// keeps every render in memory until the dev server runs out.
const isServerRender = Platform.OS === 'web' && typeof window === 'undefined';

/** null until EXPO_PUBLIC_SUPABASE_URL / _ANON_KEY are set in .env — the app then runs on sample data. */
export const supabase: SupabaseClient | null =
  url && anonKey
    ? createClient(url, anonKey, {
        auth: {
          storage: Platform.OS === 'web' ? undefined : AsyncStorage,
          flowType: 'pkce', // sign-in and reset links come back with ?code=, on the web and on Android
          autoRefreshToken: !isServerRender,
          persistSession: !isServerRender,
          detectSessionInUrl: Platform.OS === 'web',
        },
      })
    : null;

export const isSupabaseConfigured = supabase !== null;

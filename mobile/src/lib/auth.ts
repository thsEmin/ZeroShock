import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { makeRedirectUri } from 'expo-auth-session';
import { supabase } from './supabase';

WebBrowser.maybeCompleteAuthSession();

export type AuthResult = { ok: true; needsConfirm?: boolean } | { ok: false; error: string } | { ok: false; demo: true };

/** Google / Apple sign-in through Supabase OAuth. Works on web (redirect) and native (in-app browser). */
export async function signInWithProvider(provider: 'google' | 'apple'): Promise<AuthResult> {
  if (!supabase) return { ok: false, demo: true };
  const redirectTo = makeRedirectUri({ scheme: 'zeroshock', path: 'login' });

  if (Platform.OS === 'web') {
    const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo } });
    return error ? { ok: false, error: error.message } : { ok: true };
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error || !data?.url) return { ok: false, error: error?.message ?? 'No auth URL' };

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') return { ok: false, error: result.type };

  const code = new URL(result.url).searchParams.get('code');
  if (!code) return { ok: false, error: 'Missing auth code' };
  const { error: exErr } = await supabase.auth.exchangeCodeForSession(code);
  return exErr ? { ok: false, error: exErr.message } : { ok: true };
}

export async function signInWithEmail(email: string, password: string): Promise<AuthResult> {
  if (!supabase) return { ok: false, demo: true };
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function signUpWithEmail(email: string, password: string, fullName: string): Promise<AuthResult> {
  if (!supabase) return { ok: false, demo: true };
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } });
  if (error) return { ok: false, error: error.message };
  return { ok: true, needsConfirm: !data.session };
}

export async function sendPasswordReset(email: string): Promise<AuthResult> {
  if (!supabase) return { ok: false, demo: true };
  const redirectTo = makeRedirectUri({ scheme: 'zeroshock', path: 'reset' });
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
  return error ? { ok: false, error: error.message } : { ok: true };
}

/** Opens the session from a password-reset link. On the web supabase-js reads the link itself. */
export async function openResetLink(code: string | undefined): Promise<boolean> {
  if (!supabase) return false;
  if (Platform.OS !== 'web' && code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    return !error;
  }
  const { data } = await supabase.auth.getSession(); // waits for the link to be processed
  return !!data.session;
}

export async function setNewPassword(password: string): Promise<AuthResult> {
  if (!supabase) return { ok: false, demo: true };
  const { error } = await supabase.auth.updateUser({ password });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function signOut() {
  await supabase?.auth.signOut();
}

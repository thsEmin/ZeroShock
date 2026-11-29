import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { makeRedirectUri } from 'expo-auth-session';
import { supabase } from './supabase';
import { forgetPushToken } from './push';
import { useAppStore } from '../state/useAppStore';

WebBrowser.maybeCompleteAuthSession();

export type AuthResult = { ok: true; needsConfirm?: boolean } | { ok: false; error: string; exists?: true } | { ok: false; demo: true };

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
  // Without this the confirmation link opens the project's default Site URL instead of the app.
  const emailRedirectTo = makeRedirectUri({ scheme: 'zeroshock', path: 'confirm' });
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName }, emailRedirectTo } });
  if (error) return { ok: false, error: error.message, ...(error.code === 'user_already_exists' ? { exists: true as const } : {}) };
  // For an email that already has an account Supabase answers as if it worked, but sends nothing.
  if (data.user?.identities?.length === 0) return { ok: false, error: 'This email already has an account', exists: true };
  return { ok: true, needsConfirm: !data.session };
}

export async function sendPasswordReset(email: string): Promise<AuthResult> {
  if (!supabase) return { ok: false, demo: true };
  const redirectTo = makeRedirectUri({ scheme: 'zeroshock', path: 'reset' });
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
  return error ? { ok: false, error: error.message } : { ok: true };
}

/** Opens the session from a confirmation or password-reset link. On the web supabase-js reads the link itself. */
export async function openEmailLink(code: string | undefined): Promise<boolean> {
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

export type Providers = { google: boolean; apple: boolean };

/** Which sign-in buttons work, as switched on in Supabase. */
export async function enabledProviders(): Promise<Providers> {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return { google: true, apple: true }; // demo mode: both buttons continue as a guest
  try {
    const res = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } });
    const external = res.ok ? (await res.json())?.external : null;
    return { google: external?.google === true, apple: external?.apple === true };
  } catch {
    return { google: false, apple: false }; // offline: email only
  }
}

/** Signs out and forgets this person's choices, so the next account on this device starts clean. */
export async function signOut() {
  if (supabase) {
    await forgetPushToken();
    const { error } = await supabase.auth.signOut();
    if (error) await supabase.auth.signOut({ scope: 'local' }); // offline: at least sign out here
  }
  useAppStore.getState().resetUser();
}

/** Permanently deletes the signed-in account and everything stored for it. */
export async function deleteAccount(): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
  if (error) return false;
  await supabase.auth.signOut({ scope: 'local' }); // the account is gone, so only this device is left
  useAppStore.getState().resetUser();
  return true;
}

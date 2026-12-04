import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { makeRedirectUri } from 'expo-auth-session';
import { supabase } from './supabase';
import { normalizeEmail } from './authValidation';
import { forgetPushToken } from './push';
import type { StringKey } from '../i18n/strings';
import { useAppStore } from '../state/useAppStore';

WebBrowser.maybeCompleteAuthSession();

export type AuthErrorCode =
  | 'invalidCredentials'
  | 'emailNotConfirmed'
  | 'rateLimited'
  | 'weakPassword'
  | 'samePassword'
  | 'networkError'
  | 'oauthCancelled'
  | 'generic';

export type AuthResult =
  | { ok: true; needsConfirm?: boolean; redirecting?: boolean }
  | { ok: false; code: AuthErrorCode; exists?: true }
  | { ok: false; demo: true };

const ERROR_KEYS: Record<AuthErrorCode, StringKey> = {
  invalidCredentials: 'authInvalidCreds',
  emailNotConfirmed: 'authEmailUnconfirmedBody',
  rateLimited: 'authRateLimited',
  weakPassword: 'passwordWeak',
  samePassword: 'authSamePassword',
  networkError: 'authNetworkError',
  oauthCancelled: 'authGenericError',
  generic: 'authGenericError',
};

export function authErrorMessageKey(code: AuthErrorCode): StringKey {
  return ERROR_KEYS[code] ?? 'authGenericError';
}

function mapAuthError(error: { code?: string; message?: string; status?: number } | null | undefined): AuthErrorCode {
  const code = error?.code ?? '';
  const msg = error?.message ?? '';
  if (code === 'invalid_credentials' || /invalid login credentials/i.test(msg)) return 'invalidCredentials';
  if (code === 'email_not_confirmed' || /email not confirmed/i.test(msg)) return 'emailNotConfirmed';
  if (
    error?.status === 429 ||
    code === 'over_email_send_rate_limit' ||
    code === 'over_request_rate_limit' ||
    /rate limit|too many requests|for security purposes/i.test(msg)
  ) {
    return 'rateLimited';
  }
  if (code === 'weak_password' || /password should be at least|weak password/i.test(msg)) return 'weakPassword';
  if (code === 'same_password' || /different from the old password/i.test(msg)) return 'samePassword';
  if (/network|failed to fetch|fetch failed|timeout/i.test(msg)) return 'networkError';
  return 'generic';
}

/** Google / Apple sign-in through Supabase OAuth. Works on web (redirect) and native (in-app browser). */
export async function signInWithProvider(provider: 'google' | 'apple'): Promise<AuthResult> {
  if (!supabase) return { ok: false, demo: true };
  try {
    const redirectTo = makeRedirectUri({ scheme: 'zeroshock', path: 'login' });
    const queryParams = provider === 'google' ? { prompt: 'select_account' } : undefined;

    if (Platform.OS === 'web') {
      const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo, queryParams } });
      return error ? { ok: false, code: mapAuthError(error) } : { ok: true, redirecting: true };
    }

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo, queryParams, skipBrowserRedirect: true },
    });
    if (error || !data?.url) return { ok: false, code: mapAuthError(error) };

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (result.type !== 'success') return { ok: false, code: 'oauthCancelled' };

    const parsed = new URL(result.url);
    const oauthErr = parsed.searchParams.get('error_code') || parsed.searchParams.get('error');
    if (oauthErr) {
      if (oauthErr === 'access_denied') return { ok: false, code: 'oauthCancelled' };
      return { ok: false, code: mapAuthError({ code: oauthErr, message: parsed.searchParams.get('error_description') ?? '' }) };
    }
    const code = parsed.searchParams.get('code');
    if (!code) return { ok: false, code: 'generic' };
    const { error: exErr } = await supabase.auth.exchangeCodeForSession(code);
    return exErr ? { ok: false, code: mapAuthError(exErr) } : { ok: true };
  } catch {
    return { ok: false, code: 'networkError' };
  }
}

export async function signInWithEmail(email: string, password: string): Promise<AuthResult> {
  if (!supabase) return { ok: false, demo: true };
  try {
    const { error } = await supabase.auth.signInWithPassword({ email: normalizeEmail(email), password });
    if (error) return { ok: false, code: mapAuthError(error) };
    return { ok: true };
  } catch {
    return { ok: false, code: 'networkError' };
  }
}

export async function signUpWithEmail(email: string, password: string, fullName: string, username: string): Promise<AuthResult> {
  if (!supabase) return { ok: false, demo: true };
  try {
    // Without this the confirmation link opens the project's default Site URL instead of the app.
    const emailRedirectTo = makeRedirectUri({ scheme: 'zeroshock', path: 'confirm' });
    const { data, error } = await supabase.auth.signUp({
      email: normalizeEmail(email),
      password,
      // The database gives the account this username if it is still free (see handle_new_user).
      options: { data: { full_name: fullName.trim(), username: username.trim().replace(/^@+/, '').toLowerCase() }, emailRedirectTo },
    });
    if (error) {
      return { ok: false, code: mapAuthError(error), ...(error.code === 'user_already_exists' ? { exists: true as const } : {}) };
    }
    // For an email that already has an account Supabase answers as if it worked, but sends nothing.
    if (data.user?.identities?.length === 0) return { ok: false, code: 'generic', exists: true };
    return { ok: true, needsConfirm: !data.session };
  } catch {
    return { ok: false, code: 'networkError' };
  }
}

export async function resendConfirmation(email: string): Promise<AuthResult> {
  if (!supabase) return { ok: false, demo: true };
  try {
    const emailRedirectTo = makeRedirectUri({ scheme: 'zeroshock', path: 'confirm' });
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: normalizeEmail(email),
      options: { emailRedirectTo },
    });
    return error ? { ok: false, code: mapAuthError(error) } : { ok: true };
  } catch {
    return { ok: false, code: 'networkError' };
  }
}

export async function sendPasswordReset(email: string): Promise<AuthResult> {
  if (!supabase) return { ok: false, demo: true };
  try {
    const redirectTo = makeRedirectUri({ scheme: 'zeroshock', path: 'reset' });
    const { error } = await supabase.auth.resetPasswordForEmail(normalizeEmail(email), { redirectTo });
    return error ? { ok: false, code: mapAuthError(error) } : { ok: true };
  } catch {
    return { ok: false, code: 'networkError' };
  }
}

/** Opens the session from a confirmation or password-reset link. On the web supabase-js reads the link itself. */
export async function openEmailLink(code: string | undefined): Promise<boolean> {
  if (!supabase) return false;
  try {
    if (Platform.OS !== 'web' && code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      return !error;
    }
    const { data } = await supabase.auth.getSession(); // waits for the link to be processed
    return !!data.session;
  } catch {
    return false;
  }
}

export async function setNewPassword(password: string): Promise<AuthResult> {
  if (!supabase) return { ok: false, demo: true };
  try {
    const { error } = await supabase.auth.updateUser({ password });
    return error ? { ok: false, code: mapAuthError(error) } : { ok: true };
  } catch {
    return { ok: false, code: 'networkError' };
  }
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

/** True when the signed-in user has an email+password login on Supabase. */
export function hasPasswordIdentity(user: { app_metadata?: Record<string, unknown>; identities?: { provider?: string }[] } | null | undefined): boolean {
  if (!user) return false;
  if (user.app_metadata?.provider === 'email') return true;
  return Array.isArray(user.identities) && user.identities.some((i) => i.provider === 'email');
}

/** Verifies the signed-in user's password (or email for OAuth accounts without a password) before sensitive operations. */
export async function verifySensitiveAction(secret: string): Promise<{ ok: true } | { ok: false; errorKey: StringKey }> {
  const input = secret.trim();
  if (!input) return { ok: false, errorKey: 'passwordRequired' };
  if (!supabase) return { ok: true };
  const { data: sessData } = await supabase.auth.getSession();
  const user = sessData.session?.user;
  const email = user?.email;
  if (!user || !email) return { ok: false, errorKey: 'signInRequiredAction' };

  if (!hasPasswordIdentity(user)) {
    return normalizeEmail(input) === normalizeEmail(email)
      ? { ok: true }
      : { ok: false, errorKey: 'emailMismatch' };
  }
  try {
    const { error } = await supabase.auth.signInWithPassword({ email, password: secret });
    if (!error) return { ok: true };
    return { ok: false, errorKey: mapAuthError(error) === 'rateLimited' ? 'authRateLimited' : 'authInvalidCreds' };
  } catch {
    return { ok: false, errorKey: 'authNetworkError' };
  }
}

/** Resets all saved items, trip settings and preferences in Supabase (if signed in) and on this device. */
export async function resetAccountData(): Promise<boolean> {
  if (supabase) {
    try {
      const { data: sessData } = await supabase.auth.getSession();
      const userId = sessData.session?.user.id;
      if (userId) {
        await forgetPushToken();
        const { error } = await supabase
          .from('profiles')
          .update({
            home_iso2: 'AZ',
            dest_iso2: 'JP',
            traveler_type: 'tourist',
            diets: [],
            saved: { restaurants: [], events: [], routes: [] },
            trip_start: '2026-12-14',
            trip_end: '2026-12-20',
            sync: { email: false, calendar: false },
            alerts: { onBooking: true, fiveDaysBefore: true, onLanding: true },
          })
          .eq('id', userId);
        if (error) return false;
      }
    } catch {
      return false;
    }
  }
  useAppStore.getState().clearUserData();
  return true;
}

/** Temporarily freezes the account (pauses alerts/sync, marks paused metadata, and signs out). */
export async function freezeAccount(): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { data: sessData } = await supabase.auth.getSession();
    const userId = sessData.session?.user.id;
    if (!userId) return false;
    const { data: before, error: readErr } = await supabase.from('profiles').select('sync, alerts').eq('id', userId).maybeSingle();
    if (readErr) return false;
    await forgetPushToken();
    const { error: pauseErr } = await supabase
      .from('profiles')
      .update({
        sync: { email: false, calendar: false },
        alerts: { onBooking: false, fiveDaysBefore: false, onLanding: false },
      })
      .eq('id', userId);
    // Don't mark the account frozen while its alerts and email import are still on.
    if (pauseErr) return false;
    const { error: metaErr } = await supabase.auth.updateUser({ data: { frozen_at: new Date().toISOString(), paused: before } });
    if (metaErr) return false;
    const { error } = await supabase.auth.signOut();
    if (error) await supabase.auth.signOut({ scope: 'local' });
  } catch {
    return false;
  }
  useAppStore.getState().setSync('email', false);
  useAppStore.getState().setSync('calendar', false);
  useAppStore.getState().resetUser();
  return true;
}

/** After any kind of sign-in: unfreezes a frozen account and puts its alerts and sync back. */
export async function resumeFrozenAccount(): Promise<void> {
  if (!supabase) return;
  try {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user?.user_metadata?.frozen_at) return;
    // Accounts frozen before the settings were saved get the defaults for alerts.
    const paused = user.user_metadata.paused as { sync?: object; alerts?: object } | null | undefined;
    const { error } = await supabase
      .from('profiles')
      .update({
        alerts: paused?.alerts ?? { onBooking: true, fiveDaysBefore: true, onLanding: true },
        ...(paused?.sync ? { sync: paused.sync } : {}),
      })
      .eq('id', user.id);
    // Stays marked as frozen if this failed, so the next sign-in tries again.
    if (!error) await supabase.auth.updateUser({ data: { frozen_at: null, paused: null } });
  } catch {
    // tried again on the next sign-in
  }
}

/** Permanently deletes the signed-in account and everything stored for it. */
export async function deleteAccount(): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
  if (error) return false;
  await supabase.auth.signOut({ scope: 'local' }); // the account is gone, so only this device is left
  useAppStore.getState().clearUserData();
  return true;
}

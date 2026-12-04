import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View, type TextInput as RNTextInput } from 'react-native';
import { Text, TextInput } from '../components/AppText';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { AuthBanner, FieldError, PasswordInput, PasswordRules } from '../components/AuthFields';
import { Icon, type IconName } from '../components/Icon';
import { UsernameField, useUsernameStatus } from '../components/UsernameField';
import { BrandLogo, LoadingScreen, PrimaryButton, Segmented } from '../components/ui';
import { languages, useT, type StringKey } from '../i18n';
import {
  authErrorMessageKey,
  enabledProviders,
  resendConfirmation,
  signInWithEmail,
  signInWithProvider,
  signUpWithEmail,
  type AuthResult,
  type Providers,
} from '../lib/auth';
import {
  normalizeEmail,
  validateConfirmPassword,
  validateEmail,
  validateName,
  validatePasswordLogin,
  validatePasswordStrong,
} from '../lib/authValidation';
import { confirmAction, showDialog } from '../lib/confirm';
import { useSession } from '../lib/session';
import { useAppStore, type ThemeMode } from '../state/useAppStore';
import { useTheme } from '../theme';

const logo = require('../../assets/zeroshock-logo.png');

type FieldErrors = {
  name?: string;
  username?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
};

const THEME_OPTIONS: { id: ThemeMode; icon: IconName; labelKey: StringKey }[] = [
  { id: 'system', icon: 'monitor', labelKey: 'themeSystem' },
  { id: 'light', icon: 'sun', labelKey: 'themeLight' },
  { id: 'dark', icon: 'moon', labelKey: 'themeDark' },
];

function GoogleG() {
  return (
    <Svg width={20} height={20} viewBox="0 0 48 48">
      <Path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z" />
      <Path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.7z" />
      <Path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z" />
      <Path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.1 1.4-4.9 2.3-8.2 2.3-6.2 0-11.5-4.1-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
    </Svg>
  );
}

function AppleLogo({ color }: { color: string }) {
  return (
    <Svg width={18} height={20} viewBox="0 0 17 20">
      <Path fill={color} d="M14.1 10.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9C3.6 4.8 2 5.8 1.1 7.3c-1.9 3.2-.5 8 1.3 10.6.9 1.3 1.9 2.7 3.3 2.6 1.3-.1 1.8-.8 3.4-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.2-2.6 1-1.5 1.4-2.9 1.4-3-.1 0-2.9-1.1-3-4.3zM11.5 2.9c.7-.9 1.2-2.1 1.1-3.3-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.2 1.1.1 2.3-.6 3-1.5z" />
    </Svg>
  );
}

export default function Login() {
  const { t, tf, lang } = useT();
  const { colors, palette, shadow } = useTheme();
  const setLanguage = useAppStore((s) => s.setLanguage);
  const themeMode = useAppStore((s) => s.themeMode);
  const setThemeMode = useAppStore((s) => s.setThemeMode);
  const setGuest = useAppStore((s) => s.setGuest);
  const [langOpen, setLangOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const usernameCheck = useUsernameStatus(username);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [bannerError, setBannerError] = useState('');
  const [busy, setBusy] = useState(false);
  const [providers, setProviders] = useState<Providers>({ google: false, apple: false });
  const { session, loading: sessionLoading } = useSession();
  const { code: oauthCode, error: oauthError, error_code: oauthErrorCode, mode: startMode } = useLocalSearchParams<{
    mode?: string;
    code?: string;
    error?: string;
    error_code?: string;
  }>();
  // `mode=signup` opens the form on "Create account" (e.g. from the guest prompt on Profile).
  const [mode, setMode] = useState<'login' | 'signup'>(startMode === 'signup' ? 'signup' : 'login');
  const login = mode === 'login';

  const emailRef = useRef<ComponentRef<typeof RNTextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof RNTextInput>>(null);
  const confirmRef = useRef<ComponentRef<typeof RNTextInput>>(null);

  useEffect(() => {
    let cancelled = false;
    enabledProviders().then((p) => { if (!cancelled) setProviders(p); });
    return () => { cancelled = true; };
  }, []);
  const hasOauthError = Boolean((oauthError || oauthErrorCode) && oauthError !== 'access_denied' && oauthErrorCode !== 'access_denied');
  const [oauthDismissed, setOauthDismissed] = useState(false);

  // After Google sign-in on the web the browser comes back here already signed in.
  useEffect(() => { if (session) router.replace('/'); }, [session]);

  const switchMode = (next: 'login' | 'signup') => {
    if (next === mode) return;
    setMode(next);
    setPassword('');
    setConfirmPassword('');
    setErrors({});
    setBannerError('');
    setOauthDismissed(true);
  };

  const clearField = (field: keyof FieldErrors) => {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
    if (bannerError) setBannerError('');
  };

  const sendConfirmationAgain = async (targetEmail: string) => {
    const res = await resendConfirmation(targetEmail);
    if (res.ok) {
      showDialog({
        tone: 'success',
        title: t('checkEmailTitle'),
        message: t('resendSent'),
        confirmLabel: t('okBtn'),
      });
      return;
    }
    if ('code' in res) {
      showDialog({
        tone: 'warning',
        title: t('authError'),
        message: t(authErrorMessageKey(res.code)),
        confirmLabel: t('okBtn'),
      });
    }
  };

  function validateForm(): boolean {
    const next: FieldErrors = {};
    if (!login) {
      const nameErr = validateName(name);
      if (nameErr) next.name = t(nameErr);
      // A failed check (offline) doesn't block sign-up: the app asks again after sign-in if the name was taken.
      if (usernameCheck.status === 'invalid' || usernameCheck.status === 'taken') {
        next.username = t(usernameCheck.message ?? 'usernameErrEmpty');
      } else if (usernameCheck.status === 'checking') {
        next.username = t('usernameChecking');
      }
    }
    const emailErr = validateEmail(email);
    if (emailErr) next.email = t(emailErr);

    const pwErr = login ? validatePasswordLogin(password) : validatePasswordStrong(password);
    if (pwErr) next.password = t(pwErr);

    if (!login) {
      const confirmErr = validateConfirmPassword(password, confirmPassword);
      if (confirmErr) next.confirmPassword = t(confirmErr);
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handle(resultPromise: Promise<AuthResult>, targetEmail?: string) {
    if (busy) return;
    setBannerError('');
    setBusy(true);
    const r = await resultPromise;
    setBusy(false);

    if (r.ok) {
      setPassword('');
      setConfirmPassword('');
      if (r.redirecting) return;
      if (r.needsConfirm) {
        const cleanEmail = normalizeEmail(targetEmail ?? email);
        setMode('login');
        showDialog({
          tone: 'mail',
          title: t('checkEmailTitle'),
          message: tf('checkEmailDetail', { email: cleanEmail }),
          confirmLabel: t('okBtn'),
          secondaryAction: {
            label: t('resendLink'),
            onPress: () => sendConfirmationAgain(cleanEmail),
          },
        });
      } else {
        router.replace('/');
      }
      return;
    }
    if ('demo' in r) {
      showDialog({
        tone: 'info',
        title: t('demoModeTitle'),
        message: t('demoAuth'),
        confirmLabel: t('continueBtn'),
        onConfirm: () => {
          setGuest(true);
          router.replace('/');
        },
      });
      return;
    }
    if ('exists' in r) {
      setMode('login');
      setPassword('');
      setConfirmPassword('');
      setErrors({});
      showDialog({
        tone: 'info',
        title: t('accountExistsTitle'),
        message: t('accountExists'),
        confirmLabel: t('okBtn'),
      });
      return;
    }
    if (r.code === 'oauthCancelled') return;
    if (r.code === 'emailNotConfirmed') {
      const cleanEmail = normalizeEmail(targetEmail ?? email);
      showDialog({
        tone: 'mail',
        title: t('authEmailUnconfirmedTitle'),
        message: tf('authEmailUnconfirmedBody', { email: cleanEmail }),
        confirmLabel: t('okBtn'),
        secondaryAction: {
          label: t('resendLink'),
          onPress: () => sendConfirmationAgain(cleanEmail),
        },
      });
      return;
    }
    setBannerError(t(authErrorMessageKey(r.code)));
  }

  const submitEmailForm = () => {
    if (busy || !validateForm()) return;
    const cleanEmail = normalizeEmail(email);
    setEmail(cleanEmail);
    void handle(
      login ? signInWithEmail(cleanEmail, password) : signUpWithEmail(cleanEmail, password, name, username),
      cleanEmail
    );
  };

  const continueAsGuest = () => {
    confirmAction(
      t('guestTitle'),
      t('guestBody'),
      t('cancel'),
      t('continueBtn'),
      () => {
        setGuest(true);
        router.replace('/');
      },
      'info'
    );
  };

  const activeThemeOpt = THEME_OPTIONS.find((x) => x.id === themeMode) ?? THEME_OPTIONS[0];

  if (oauthCode && sessionLoading) {
    return <LoadingScreen />;
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.inner}>
            <View style={styles.topControls}>
              <View style={styles.dropdownWrap}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('themeAria')}
                  accessibilityState={{ expanded: themeOpen }}
                  onPress={() => { setThemeOpen(!themeOpen); setLangOpen(false); }}
                  style={({ pressed }) => [
                    styles.pillBtn,
                    shadow.card,
                    { borderColor: colors.borderSubtle, backgroundColor: colors.surface },
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Icon name={activeThemeOpt.icon} size={15} color={colors.textMuted} strokeWidth={1.7} />
                  <Text style={[styles.pillCode, { color: colors.text }]}>{t(activeThemeOpt.labelKey)}</Text>
                  <Icon name="chevronDown" size={14} color={colors.textMuted} strokeWidth={1.8} />
                </Pressable>
                {themeOpen && (
                  <View style={[styles.dropdownMenu, shadow.card, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
                    {THEME_OPTIONS.map((opt) => {
                      const on = opt.id === themeMode;
                      return (
                        <Pressable
                          key={opt.id}
                          accessibilityRole="button"
                          accessibilityState={{ selected: on }}
                          onPress={() => { setThemeMode(opt.id); setThemeOpen(false); }}
                          style={({ pressed }) => [
                            styles.dropdownItem,
                            on && { backgroundColor: colors.surfaceSubtle },
                            pressed && { opacity: 0.78 },
                          ]}
                        >
                          <Icon name={opt.icon} size={16} color={on ? colors.text : colors.textMuted} strokeWidth={1.7} />
                          <Text style={[styles.dropdownName, { color: colors.text }, on && { fontWeight: '700' }]}>{t(opt.labelKey)}</Text>
                          {on && <Icon name="check" size={16} color={colors.text} strokeWidth={2.2} />}
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>

              <View style={styles.dropdownWrap}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('langAria')}
                  accessibilityState={{ expanded: langOpen }}
                  onPress={() => { setLangOpen(!langOpen); setThemeOpen(false); }}
                  style={({ pressed }) => [
                    styles.pillBtn,
                    shadow.card,
                    { borderColor: colors.borderSubtle, backgroundColor: colors.surface },
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Icon name="globe" size={15} color={colors.textMuted} strokeWidth={1.7} />
                  <Text style={[styles.pillCode, { color: colors.text }]}>{lang.toUpperCase()}</Text>
                  <Icon name="chevronDown" size={14} color={colors.textMuted} strokeWidth={1.8} />
                </Pressable>
                {langOpen && (
                  <View style={[styles.dropdownMenu, shadow.card, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
                    {languages.map((l) => (
                      <Pressable
                        key={l.id}
                        accessibilityRole="button"
                        accessibilityState={{ selected: l.id === lang }}
                        onPress={() => { setLanguage(l.id); setLangOpen(false); }}
                        style={({ pressed }) => [
                          styles.dropdownItem,
                          l.id === lang && { backgroundColor: colors.surfaceSubtle },
                          pressed && { opacity: 0.78 },
                        ]}
                      >
                        <Text style={[styles.langItemCode, { color: colors.textMuted }]}>{l.code}</Text>
                        <Text style={[styles.dropdownName, { color: colors.text }, l.id === lang && { fontWeight: '700' }]}>{l.name}</Text>
                        {l.id === lang && <Icon name="check" size={16} color={colors.text} strokeWidth={2.2} />}
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>
            </View>

            <View style={{ alignItems: 'center', gap: 4, marginTop: 28 }}>
              <BrandLogo source={logo} width={96} height={100} rounded={16} padding={8} />
              <Text style={[styles.heading, { color: colors.text }]} accessibilityRole="header">{login ? t('loginHeading') : t('signupHeading')}</Text>
              <Text style={[styles.sub, { color: colors.textMuted }]}>{login ? t('loginSub') : t('signupSub')}</Text>
            </View>

            <Segmented
              value={mode}
              onChange={switchMode}
              options={[{ value: 'login', label: t('tabLogin') }, { value: 'signup', label: t('tabSignup') }]}
            />

            {providers.google && (
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() => handle(signInWithProvider('google'))}
                style={({ pressed }) => [
                  styles.googleBtn,
                  shadow.card,
                  { borderColor: colors.border, backgroundColor: colors.surface },
                  busy && { opacity: 0.6 },
                  pressed && !busy && { opacity: 0.84 },
                ]}
              >
                <GoogleG />
                <Text style={[styles.googleText, { color: colors.text }]}>{t('google')}</Text>
              </Pressable>
            )}
            {providers.apple && (
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() => handle(signInWithProvider('apple'))}
                style={({ pressed }) => [
                  styles.appleBtn,
                  { backgroundColor: colors.actionFill },
                  busy && { opacity: 0.6 },
                  pressed && !busy && { opacity: 0.84 },
                ]}
              >
                <AppleLogo color={colors.onFill} />
                <Text style={[styles.appleText, { color: colors.onFill }]}>{t('apple')}</Text>
              </Pressable>
            )}

            {(providers.google || providers.apple) && (
              <View style={styles.dividerRow}>
                <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />
                <Text style={[styles.dividerText, { color: colors.textMuted }]}>{t('orEmail')}</Text>
                <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />
              </View>
            )}

            {!login && (
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.text }]}>{t('fullName')}</Text>
                <TextInput
                  value={name}
                  onChangeText={(v) => { setName(v); clearField('name'); }}
                  placeholder={t('fullNamePh')}
                  placeholderTextColor={colors.textMuted}
                  autoComplete="name"
                  returnKeyType="next"
                  onSubmitEditing={() => emailRef.current?.focus()}
                  editable={!busy}
                  accessibilityLabel={t('fullName')}
                  style={[
                    styles.input,
                    { borderColor: colors.border, color: colors.text, backgroundColor: colors.surface },
                    !!errors.name && { borderColor: palette.coralStrong, backgroundColor: palette.coralTint },
                  ]}
                />
                <FieldError message={errors.name} />
              </View>
            )}
            {!login && (
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.text }]}>{t('usernameLabel')}</Text>
                <UsernameField
                  value={username}
                  onChangeText={(v) => { setUsername(v); clearField('username'); }}
                  editable={!busy}
                  error={errors.username}
                  onSubmitEditing={() => emailRef.current?.focus()}
                />
              </View>
            )}
            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.text }]}>{t('email')}</Text>
              <TextInput
                ref={emailRef}
                value={email}
                onChangeText={(v) => { setEmail(v); clearField('email'); }}
                placeholder={t('emailPh')}
                placeholderTextColor={colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
                editable={!busy}
                accessibilityLabel={t('email')}
                style={[
                  styles.input,
                  { borderColor: colors.border, color: colors.text, backgroundColor: colors.surface },
                  !!errors.email && { borderColor: palette.coralStrong, backgroundColor: palette.coralTint },
                ]}
              />
              <FieldError message={errors.email} />
            </View>
            <View style={styles.field}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={[styles.label, { color: colors.text }]}>{t('password')}</Text>
                {login && (
                  <Pressable accessibilityRole="link" onPress={() => router.navigate('/forgot')} hitSlop={8}>
                    <Text style={[styles.link, { color: colors.link }]}>{t('forgot')}</Text>
                  </Pressable>
                )}
              </View>
              <PasswordInput
                ref={passwordRef}
                value={password}
                onChangeText={(v) => { setPassword(v); clearField('password'); }}
                placeholder={login ? t('pwLogin') : t('pwNew')}
                autoComplete={login ? 'current-password' : 'new-password'}
                returnKeyType={login ? 'done' : 'next'}
                onSubmitEditing={login ? submitEmailForm : () => confirmRef.current?.focus()}
                editable={!busy}
                invalid={!!errors.password}
                accessibilityLabel={t('password')}
              />
              {!login && <PasswordRules password={password} />}
              <FieldError message={errors.password} />
            </View>

            {!login && (
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.text }]}>{t('confirmPassword')}</Text>
                <PasswordInput
                  ref={confirmRef}
                  value={confirmPassword}
                  onChangeText={(v) => { setConfirmPassword(v); clearField('confirmPassword'); }}
                  placeholder={t('confirmPasswordPh')}
                  autoComplete="new-password"
                  returnKeyType="done"
                  onSubmitEditing={submitEmailForm}
                  editable={!busy}
                  invalid={!!errors.confirmPassword}
                  accessibilityLabel={t('confirmPassword')}
                />
                <FieldError message={errors.confirmPassword} />
              </View>
            )}

            <AuthBanner message={bannerError || (hasOauthError && !oauthDismissed ? t('authGenericError') : '')} />

            {busy ? (
              <ActivityIndicator color={palette.tealStrong} style={{ height: 50 }} />
            ) : (
              <PrimaryButton
                label={login ? t('tabLogin') : t('tabSignup')}
                onPress={submitEmailForm}
              />
            )}

            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={continueAsGuest}
              style={({ pressed }) => [{ alignSelf: 'center', padding: 8 }, pressed && !busy && { opacity: 0.72 }]}
            >
              <Text style={[styles.link, { color: colors.link, fontSize: 14 }]}>{t('guest')}</Text>
            </Pressable>
            <Text style={[styles.terms, { color: colors.textMuted }]}>
              {t('termsA')}{' '}
              <Text accessibilityRole="link" onPress={() => router.navigate('/terms')} style={[styles.termsLink, { color: colors.link }]}>
                {t('terms')}
              </Text>{' '}
              {t('and')}{' '}
              <Text accessibilityRole="link" onPress={() => router.navigate('/privacy')} style={[styles.termsLink, { color: colors.link }]}>
                {t('privacy')}
              </Text>
              {t('termsB')}
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 24, paddingTop: 12, flexGrow: 1 },
  inner: { width: '100%', maxWidth: 440, alignSelf: 'center', gap: 12 },
  topControls: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 8, zIndex: 20, marginBottom: -36 },
  dropdownWrap: { position: 'relative', alignItems: 'flex-end' },
  pillBtn: { height: 36, paddingHorizontal: 12, borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, flexDirection: 'row', alignItems: 'center', gap: 6 },
  pillCode: { fontWeight: '700', fontSize: 12.5 },
  dropdownMenu: { position: 'absolute', top: 42, right: 0, zIndex: 30, borderWidth: StyleSheet.hairlineWidth, borderRadius: 16, padding: 4, minWidth: 168, shadowColor: '#000000', shadowOpacity: 0.14, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 6 },
  dropdownItem: { height: 42, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, borderRadius: 10 },
  langItemCode: { width: 26, fontSize: 11, fontWeight: '700' },
  dropdownName: { flex: 1, fontSize: 14 },
  heading: { fontSize: 22, fontWeight: '800', textAlign: 'center', marginTop: 4 },
  sub: { fontSize: 14, textAlign: 'center' },
  googleBtn: { height: 50, borderRadius: 25, borderWidth: StyleSheet.hairlineWidth, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  googleText: { fontSize: 15, fontWeight: '600' },
  appleBtn: { height: 50, borderRadius: 25, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  appleText: { fontSize: 15, fontWeight: '600' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  divider: { flex: 1, height: StyleSheet.hairlineWidth },
  dividerText: { fontSize: 12.5 },
  field: { gap: 4 },
  label: { fontSize: 12.5, fontWeight: '600' },
  input: { height: 46, borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, paddingHorizontal: 14, fontSize: 15 },
  link: { fontSize: 12.5, fontWeight: '600' },
  terms: { fontSize: 11.5, lineHeight: 17, textAlign: 'center' },
  termsLink: { fontWeight: '600', textDecorationLine: 'underline' },
});

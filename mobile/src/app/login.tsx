import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../components/AppText';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Icon } from '../components/Icon';
import { PrimaryButton, Segmented } from '../components/ui';
import { languages, useT } from '../i18n';
import { enabledProviders, signInWithEmail, signInWithProvider, signUpWithEmail, type AuthResult, type Providers } from '../lib/auth';
import { useSession } from '../lib/session';
import { useAppStore } from '../state/useAppStore';
import { colors, palette } from '../theme';

const logo = require('../../assets/zeroshock-logo.png');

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

function AppleLogo() {
  return (
    <Svg width={18} height={20} viewBox="0 0 17 20">
      <Path fill="#fff" d="M14.1 10.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9C3.6 4.8 2 5.8 1.1 7.3c-1.9 3.2-.5 8 1.3 10.6.9 1.3 1.9 2.7 3.3 2.6 1.3-.1 1.8-.8 3.4-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.2-2.6 1-1.5 1.4-2.9 1.4-3-.1 0-2.9-1.1-3-4.3zM11.5 2.9c.7-.9 1.2-2.1 1.1-3.3-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.2 1.1.1 2.3-.6 3-1.5z" />
    </Svg>
  );
}

export default function Login() {
  const { t, lang } = useT();
  const setLanguage = useAppStore((s) => s.setLanguage);
  const setGuest = useAppStore((s) => s.setGuest);
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [langOpen, setLangOpen] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const login = mode === 'login';
  const [providers, setProviders] = useState<Providers>({ google: false, apple: false });
  const { session } = useSession();

  useEffect(() => {
    let cancelled = false;
    enabledProviders().then((p) => { if (!cancelled) setProviders(p); });
    return () => { cancelled = true; };
  }, []);
  // After Google sign-in on the web the browser comes back here already signed in.
  useEffect(() => { if (session) router.replace('/'); }, [session]);

  const notify = (msg: string) => (Platform.OS === 'web' ? window.alert(msg) : Alert.alert('ZeroShock', msg));

  async function handle(result: Promise<AuthResult>) {
    setBusy(true);
    const r = await result;
    setBusy(false);
    if (r.ok) {
      if (r.needsConfirm) notify(t('checkEmail'));
      else router.replace('/');
      return;
    }
    if ('demo' in r) {
      notify(t('demoAuth'));
      setGuest(true);
      router.replace('/');
      return;
    }
    if ('exists' in r) {
      setMode('login');
      notify(t('accountExists'));
      return;
    }
    notify(`${t('authError')}: ${r.error}`);
  }

  const continueAsGuest = () => { setGuest(true); router.replace('/'); };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.inner}>
            <View style={styles.langWrap}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('langAria')}
                accessibilityState={{ expanded: langOpen }}
                onPress={() => setLangOpen(!langOpen)}
                style={styles.langBtn}
              >
                <Icon name="globe" size={16} color={palette.tealStrong} strokeWidth={2} />
                <Text style={styles.langCode}>{lang.toUpperCase()}</Text>
                <Icon name="chevronDown" size={14} color={colors.textMuted} strokeWidth={2.2} />
              </Pressable>
              {langOpen && (
                <View style={styles.langMenu}>
                  {languages.map((l) => (
                    <Pressable
                      key={l.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected: l.id === lang }}
                      onPress={() => { setLanguage(l.id); setLangOpen(false); }}
                      style={[styles.langItem, l.id === lang && { backgroundColor: palette.tealTint }]}
                    >
                      <Text style={styles.langItemCode}>{l.code}</Text>
                      <Text style={[styles.langItemName, l.id === lang && { fontWeight: '700' }]}>{l.name}</Text>
                      {l.id === lang && <Icon name="check" size={16} color={palette.tealStrong} strokeWidth={3} />}
                    </Pressable>
                  ))}
                </View>
              )}
            </View>

            <View style={{ alignItems: 'center', gap: 4 }}>
              <Image source={logo} style={{ width: 96, height: 100 }} contentFit="contain" accessibilityLabel="ZeroShock" />
              <Text style={styles.heading} accessibilityRole="header">{login ? t('loginHeading') : t('signupHeading')}</Text>
              <Text style={styles.sub}>{login ? t('loginSub') : t('signupSub')}</Text>
            </View>

            <Segmented
              value={mode}
              onChange={setMode}
              options={[{ value: 'login', label: t('tabLogin') }, { value: 'signup', label: t('tabSignup') }]}
            />

            {providers.google && (
              <Pressable accessibilityRole="button" onPress={() => handle(signInWithProvider('google'))} style={styles.googleBtn}>
                <GoogleG />
                <Text style={styles.googleText}>{t('google')}</Text>
              </Pressable>
            )}
            {providers.apple && (
              <Pressable accessibilityRole="button" onPress={() => handle(signInWithProvider('apple'))} style={styles.appleBtn}>
                <AppleLogo />
                <Text style={styles.appleText}>{t('apple')}</Text>
              </Pressable>
            )}

            {(providers.google || providers.apple) && (
              <View style={styles.dividerRow}>
                <View style={styles.divider} />
                <Text style={styles.dividerText}>{t('orEmail')}</Text>
                <View style={styles.divider} />
              </View>
            )}

            {!login && (
              <View style={styles.field}>
                <Text style={styles.label}>{t('fullName')}</Text>
                <TextInput value={name} onChangeText={setName} placeholder={t('fullNamePh')} placeholderTextColor={colors.textMuted}
                  autoComplete="name" accessibilityLabel={t('fullName')} style={styles.input} />
              </View>
            )}
            <View style={styles.field}>
              <Text style={styles.label}>{t('email')}</Text>
              <TextInput value={email} onChangeText={setEmail} placeholder={t('emailPh')} placeholderTextColor={colors.textMuted}
                keyboardType="email-address" autoCapitalize="none" autoComplete="email" accessibilityLabel={t('email')} style={styles.input} />
            </View>
            <View style={styles.field}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={styles.label}>{t('password')}</Text>
                {login && (
                  <Pressable accessibilityRole="link" onPress={() => router.navigate('/forgot')} hitSlop={8}>
                    <Text style={styles.link}>{t('forgot')}</Text>
                  </Pressable>
                )}
              </View>
              <View style={[styles.input, { flexDirection: 'row', alignItems: 'center', paddingRight: 4 }]}>
                <TextInput value={password} onChangeText={setPassword} secureTextEntry={!showPw}
                  placeholder={login ? t('pwLogin') : t('pwNew')} placeholderTextColor={colors.textMuted}
                  autoComplete={login ? 'current-password' : 'new-password'} accessibilityLabel={t('password')}
                  style={{ flex: 1, fontSize: 15, color: colors.text, height: '100%' }} />
                <Pressable accessibilityRole="button" accessibilityLabel={showPw ? t('hidePw') : t('showPw')} onPress={() => setShowPw(!showPw)} style={styles.eye}>
                  <Icon name="eye" size={20} color={colors.textMuted} />
                </Pressable>
              </View>
            </View>

            {busy ? (
              <ActivityIndicator color={palette.coralStrong} style={{ height: 52 }} />
            ) : (
              <PrimaryButton
                label={login ? t('tabLogin') : t('tabSignup')}
                onPress={() => handle(login ? signInWithEmail(email, password) : signUpWithEmail(email, password, name))}
              />
            )}

            <Pressable accessibilityRole="button" onPress={continueAsGuest} style={{ alignSelf: 'center', padding: 8 }}>
              <Text style={[styles.link, { fontSize: 14 }]}>{t('guest')}</Text>
            </Pressable>
            <Text style={styles.terms}>
              {t('termsA')} <Text style={styles.termsLink}>{t('terms')}</Text> {t('and')} <Text style={styles.termsLink}>{t('privacy')}</Text>{t('termsB')}
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: 24, paddingTop: 12, flexGrow: 1 },
  inner: { width: '100%', maxWidth: 440, alignSelf: 'center', gap: 12 },
  langWrap: { alignSelf: 'flex-end', alignItems: 'flex-end', zIndex: 10, gap: 6, marginBottom: -36 },
  langBtn: { height: 36, paddingHorizontal: 10, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', gap: 6 },
  langCode: { fontWeight: '700', fontSize: 13, color: colors.text },
  langMenu: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 4, minWidth: 180, shadowColor: '#000000', shadowOpacity: 0.14, shadowRadius: 16, elevation: 6 },
  langItem: { height: 44, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, borderRadius: 8 },
  langItemCode: { width: 26, fontSize: 11, fontWeight: '700', color: colors.textMuted },
  langItemName: { flex: 1, fontSize: 14, color: colors.text },
  heading: { fontSize: 22, fontWeight: '800', color: colors.text, textAlign: 'center', marginTop: 4 },
  sub: { fontSize: 14, color: colors.textMuted, textAlign: 'center' },
  googleBtn: { height: 50, borderRadius: 999, borderWidth: 1, borderColor: palette.midnightNavy, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  googleText: { fontSize: 15, fontWeight: '600', color: colors.text },
  appleBtn: { height: 50, borderRadius: 999, backgroundColor: palette.midnightNavy, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  appleText: { fontSize: 15, fontWeight: '600', color: '#fff' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  divider: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { fontSize: 12.5, color: colors.textMuted },
  field: { gap: 4 },
  label: { fontSize: 12.5, fontWeight: '600', color: colors.text },
  input: { height: 46, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 14, fontSize: 15, color: colors.text, backgroundColor: '#fff' },
  eye: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  link: { fontSize: 12.5, fontWeight: '600', color: colors.link },
  terms: { fontSize: 11.5, lineHeight: 17, color: colors.textMuted, textAlign: 'center' },
  termsLink: { fontWeight: '600', color: colors.link, textDecorationLine: 'underline' },
});

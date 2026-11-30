import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, StyleSheet, View, type TextInput as RNTextInput } from 'react-native';
import { Text } from '../components/AppText';
import { router, useLocalSearchParams } from 'expo-router';
import { AuthBanner, FieldError, PasswordInput, PasswordRules } from '../components/AuthFields';
import { Icon } from '../components/Icon';
import { Card, Muted, PrimaryButton, Screen } from '../components/ui';
import { useT } from '../i18n';
import { authErrorMessageKey, openEmailLink, setNewPassword } from '../lib/auth';
import { validateConfirmPassword, validatePasswordStrong } from '../lib/authValidation';
import { showDialog } from '../lib/confirm';
import { useTheme } from '../theme';

/** Opened from the password-reset email: choose a new password. */
export default function Reset() {
  const { t } = useT();
  const { colors, palette } = useTheme();
  const { code, error: linkError, error_code } = useLocalSearchParams<{ code?: string; error?: string; error_code?: string }>();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [state, setState] = useState<'checking' | 'ready' | 'busy' | 'done' | 'invalid'>('checking');
  const [pwError, setPwError] = useState('');
  const [confirmError, setConfirmError] = useState('');
  const [bannerError, setBannerError] = useState('');
  const confirmRef = useRef<ComponentRef<typeof RNTextInput>>(null);

  useEffect(() => {
    let cancelled = false;
    (error_code || linkError ? Promise.resolve(false) : openEmailLink(code)).then((ok) => {
      if (!cancelled) setState(ok ? 'ready' : 'invalid');
    });
    return () => { cancelled = true; };
    // The link is read once: the code can't be used a second time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit() {
    if (state === 'busy') return;
    const pErr = validatePasswordStrong(password);
    const cErr = validateConfirmPassword(password, confirmPassword);
    setPwError(pErr ? t(pErr) : '');
    setConfirmError(cErr ? t(cErr) : '');
    setBannerError('');
    if (pErr || cErr) return;

    setState('busy');
    const r = await setNewPassword(password);
    if (r.ok) {
      setPassword('');
      setConfirmPassword('');
      setState('done');
      showDialog({
        tone: 'success',
        title: t('resetDoneTitle'),
        message: t('resetDone'),
        confirmLabel: t('nextBtn'),
        onConfirm: () => router.replace('/'),
      });
      return;
    }
    setState('ready');
    setBannerError('code' in r ? t(authErrorMessageKey(r.code)) : t('authGenericError'));
  }

  return (
    <Screen>
      <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">{t('resetTitle')}</Text>
      {state === 'checking' && <ActivityIndicator color={palette.tealStrong} />}
      {state === 'invalid' && (
        <Card style={{ gap: 14 }}>
          <View style={[styles.warnBadge, { backgroundColor: palette.coralTint, borderColor: palette.coralTintBorder }]}>
            <Icon name="warning" size={20} color={palette.coralStrong} strokeWidth={2.2} />
          </View>
          <Muted style={styles.body}>{t('resetInvalid')}</Muted>
          <PrimaryButton label={t('resetAgain')} onPress={() => router.replace('/forgot')} />
        </Card>
      )}
      {(state === 'ready' || state === 'busy') && (
        <>
          <Muted style={styles.body}>{t('resetBody')}</Muted>
          <View style={{ gap: 4 }}>
            <Text style={[styles.label, { color: colors.text }]}>{t('password')}</Text>
            <PasswordInput
              value={password}
              onChangeText={(v) => { setPassword(v); if (pwError) setPwError(''); if (bannerError) setBannerError(''); }}
              placeholder={t('pwNew')}
              autoComplete="new-password"
              returnKeyType="next"
              onSubmitEditing={() => confirmRef.current?.focus()}
              editable={state !== 'busy'}
              invalid={!!pwError}
              accessibilityLabel={t('password')}
            />
            <PasswordRules password={password} />
            <FieldError message={pwError} />
          </View>
          <View style={{ gap: 4 }}>
            <Text style={[styles.label, { color: colors.text }]}>{t('confirmPassword')}</Text>
            <PasswordInput
              ref={confirmRef}
              value={confirmPassword}
              onChangeText={(v) => { setConfirmPassword(v); if (confirmError) setConfirmError(''); if (bannerError) setBannerError(''); }}
              placeholder={t('confirmPasswordPh')}
              autoComplete="new-password"
              returnKeyType="done"
              onSubmitEditing={submit}
              editable={state !== 'busy'}
              invalid={!!confirmError}
              accessibilityLabel={t('confirmPassword')}
            />
            <FieldError message={confirmError} />
          </View>
          <AuthBanner message={bannerError} />
          {state === 'busy' ? (
            <ActivityIndicator color={palette.tealStrong} style={{ height: 50 }} />
          ) : (
            <PrimaryButton label={t('resetSave')} onPress={submit} />
          )}
        </>
      )}
      {state === 'done' && (
        <>
          <View style={[styles.done, { backgroundColor: palette.tealTint, borderColor: palette.tealTintBorder }]} accessibilityLiveRegion="polite">
            <Icon name="check" size={18} color={palette.tealStrong} strokeWidth={2.6} />
            <Text style={[styles.doneText, { color: palette.pricePillText }]}>{t('resetDone')}</Text>
          </View>
          <PrimaryButton label={t('nextBtn')} onPress={() => router.replace('/')} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '800', marginTop: 16 },
  body: { fontSize: 15, lineHeight: 22 },
  label: { fontSize: 12.5, fontWeight: '600' },
  warnBadge: { width: 42, height: 42, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  done: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14, borderRadius: 12, borderWidth: 1 },
  doneText: { flex: 1, fontSize: 14, fontWeight: '600' },
});

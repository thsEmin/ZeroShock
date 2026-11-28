import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../components/AppText';
import { router, useLocalSearchParams } from 'expo-router';
import { Icon } from '../components/Icon';
import { Muted, PrimaryButton, Screen } from '../components/ui';
import { useT } from '../i18n';
import { openResetLink, setNewPassword } from '../lib/auth';
import { colors, palette } from '../theme';

/** Opened from the password-reset email: choose a new password. */
export default function Reset() {
  const { t } = useT();
  const { code, error_code } = useLocalSearchParams<{ code?: string; error_code?: string }>();
  const [password, setPassword] = useState('');
  const [state, setState] = useState<'checking' | 'ready' | 'busy' | 'done' | 'invalid'>('checking');
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (error_code ? Promise.resolve(false) : openResetLink(code)).then((ok) => {
      if (!cancelled) setState(ok ? 'ready' : 'invalid');
    });
    return () => { cancelled = true; };
    // The link is read once: the code can't be used a second time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit() {
    if (password.length < 8) return setError(t('resetShort'));
    setError('');
    setState('busy');
    const r = await setNewPassword(password);
    if (r.ok) return setState('done');
    setState('ready');
    setError('error' in r ? r.error : t('authError'));
  }

  return (
    <Screen>
      <Text style={styles.title} accessibilityRole="header">{t('resetTitle')}</Text>
      {state === 'checking' && <ActivityIndicator color={palette.tealStrong} />}
      {state === 'invalid' && (
        <>
          <Muted style={styles.body}>{t('resetInvalid')}</Muted>
          <PrimaryButton label={t('resetAgain')} onPress={() => router.replace('/forgot')} />
        </>
      )}
      {(state === 'ready' || state === 'busy') && (
        <>
          <Muted style={styles.body}>{t('resetBody')}</Muted>
          <View style={{ gap: 4 }}>
            <Text style={styles.label}>{t('password')}</Text>
            <TextInput value={password} onChangeText={(v) => { setPassword(v); setError(''); }} secureTextEntry autoCapitalize="none"
              placeholder={t('pwNew')} placeholderTextColor={colors.textMuted} autoComplete="new-password"
              accessibilityLabel={t('password')} onSubmitEditing={submit} style={[styles.input, !!error && { borderColor: palette.coralStrong }]} />
            {!!error && <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>}
          </View>
          <PrimaryButton label={t('resetSave')} onPress={submit} disabled={state === 'busy'} />
        </>
      )}
      {state === 'done' && (
        <>
          <View style={styles.done} accessibilityLiveRegion="polite">
            <Icon name="check" size={18} color={palette.tealStrong} strokeWidth={2.6} />
            <Text style={styles.doneText}>{t('resetDone')}</Text>
          </View>
          <PrimaryButton label={t('nextBtn')} onPress={() => router.replace('/')} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '800', color: colors.text, marginTop: 16 },
  body: { fontSize: 15, lineHeight: 22 },
  label: { fontSize: 12.5, fontWeight: '600', color: colors.text },
  input: { height: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 14, fontSize: 15, color: colors.text, backgroundColor: '#fff' },
  error: { fontSize: 13, color: palette.coralStrong, fontWeight: '600' },
  done: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14, borderRadius: 12, backgroundColor: palette.tealTint, borderWidth: 1, borderColor: palette.tealTintBorder },
  doneText: { flex: 1, fontSize: 14, fontWeight: '600', color: palette.pricePillText },
});

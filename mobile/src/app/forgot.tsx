import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../components/AppText';
import { router } from 'expo-router';
import { AuthBanner, FieldError } from '../components/AuthFields';
import { Icon } from '../components/Icon';
import { Muted, PrimaryButton, Screen } from '../components/ui';
import { useT } from '../i18n';
import { authErrorMessageKey, sendPasswordReset } from '../lib/auth';
import { normalizeEmail, validateEmail } from '../lib/authValidation';
import { showDialog } from '../lib/confirm';
import { useTheme } from '../theme';

export default function Forgot() {
  const { t, tf } = useT();
  const { colors, palette } = useTheme();
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle');
  const [fieldError, setFieldError] = useState('');
  const [bannerError, setBannerError] = useState('');

  async function submit() {
    if (state === 'busy') return;
    const errKey = validateEmail(email);
    if (errKey) {
      setFieldError(t(errKey));
      return;
    }
    const cleanEmail = normalizeEmail(email);
    setEmail(cleanEmail);
    setFieldError('');
    setBannerError('');
    setState('busy');
    const r = await sendPasswordReset(cleanEmail);
    if (r.ok || 'demo' in r) {
      setState('sent');
      showDialog({
        tone: 'mail',
        title: t('forgotSentTitle'),
        message: tf('forgotSentDetail', { email: cleanEmail }),
        confirmLabel: t('okBtn'),
      });
      return;
    }
    setState('idle');
    setBannerError(t(authErrorMessageKey(r.code)));
  }

  return (
    <Screen>
      <Pressable accessibilityRole="button" accessibilityLabel={t('backToLogin')} onPress={() => router.replace('/login')} style={styles.back}>
        <Icon name="chevronLeft" size={22} />
      </Pressable>
      <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">{t('forgotTitle')}</Text>
      <Muted style={{ fontSize: 15, lineHeight: 22 }}>{t('forgotBody')}</Muted>
      <View style={{ gap: 4 }}>
        <Text style={[styles.label, { color: colors.text }]}>{t('email')}</Text>
        <TextInput
          value={email}
          onChangeText={(v) => { setEmail(v); if (fieldError) setFieldError(''); if (bannerError) setBannerError(''); }}
          placeholder={t('emailPh')}
          placeholderTextColor={colors.textMuted}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          returnKeyType="done"
          onSubmitEditing={submit}
          editable={state !== 'busy'}
          accessibilityLabel={t('email')}
          style={[
            styles.input,
            { borderColor: colors.border, color: colors.text, backgroundColor: colors.surface },
            !!fieldError && { borderColor: palette.coralStrong, backgroundColor: palette.coralTint },
          ]}
        />
        <FieldError message={fieldError} />
      </View>
      <AuthBanner message={bannerError} />
      {state === 'sent' ? (
        <View style={[styles.sent, { backgroundColor: palette.tealTint, borderColor: palette.tealTintBorder }]} accessibilityLiveRegion="polite">
          <Icon name="check" size={18} color={palette.tealStrong} strokeWidth={2.6} />
          <Text style={[styles.sentText, { color: palette.pricePillText }]}>{t('linkSent')}</Text>
        </View>
      ) : state === 'busy' ? (
        <ActivityIndicator color={palette.tealStrong} style={{ height: 50 }} />
      ) : (
        <PrimaryButton label={t('sendLink')} onPress={submit} />
      )}
      <Pressable accessibilityRole="button" onPress={() => router.replace('/login')} style={{ alignSelf: 'center', padding: 8 }}>
        <Text style={[styles.link, { color: colors.link }]}>{t('backToLogin')}</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: -10 },
  title: { fontSize: 26, fontWeight: '800' },
  label: { fontSize: 12.5, fontWeight: '600' },
  input: { height: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, fontSize: 15 },
  sent: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14, borderRadius: 12, borderWidth: 1 },
  sentText: { flex: 1, fontSize: 14, fontWeight: '600' },
  link: { fontSize: 14, fontWeight: '600' },
});

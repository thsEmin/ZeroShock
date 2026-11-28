import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../components/AppText';
import { router } from 'expo-router';
import { Icon } from '../components/Icon';
import { Muted, PrimaryButton, Screen } from '../components/ui';
import { useT } from '../i18n';
import { sendPasswordReset } from '../lib/auth';
import { colors, palette } from '../theme';

export default function Forgot() {
  const { t } = useT();
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'sent' | 'invalid' | 'error'>('idle');
  const [error, setError] = useState('');

  async function submit() {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setState('invalid');
    setState('busy');
    const r = await sendPasswordReset(email.trim());
    if (r.ok || 'demo' in r) setState('sent');
    else { setError(r.error); setState('error'); }
  }

  return (
    <Screen>
      <Pressable accessibilityRole="button" accessibilityLabel={t('backToLogin')} onPress={() => router.replace('/login')} style={styles.back}>
        <Icon name="chevronLeft" size={22} />
      </Pressable>
      <Text style={styles.title} accessibilityRole="header">{t('forgotTitle')}</Text>
      <Muted style={{ fontSize: 15, lineHeight: 22 }}>{t('forgotBody')}</Muted>
      <View style={{ gap: 4 }}>
        <Text style={styles.label}>{t('email')}</Text>
        <TextInput value={email} onChangeText={(v) => { setEmail(v); if (state === 'invalid') setState('idle'); }}
          placeholder={t('emailPh')} placeholderTextColor={colors.textMuted} keyboardType="email-address" autoCapitalize="none"
          autoComplete="email" accessibilityLabel={t('email')} style={[styles.input, state === 'invalid' && { borderColor: palette.coralStrong }]} />
        {state === 'invalid' && <Text style={styles.error} accessibilityLiveRegion="polite">{t('invalidEmail')}</Text>}
        {state === 'error' && <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>}
      </View>
      {state === 'sent' ? (
        <View style={styles.sent} accessibilityLiveRegion="polite">
          <Icon name="check" size={18} color={palette.tealStrong} strokeWidth={2.6} />
          <Text style={styles.sentText}>{t('linkSent')}</Text>
        </View>
      ) : (
        <PrimaryButton label={t('sendLink')} onPress={submit} disabled={state === 'busy'} />
      )}
      <Pressable accessibilityRole="button" onPress={() => router.replace('/login')} style={{ alignSelf: 'center', padding: 8 }}>
        <Text style={styles.link}>{t('backToLogin')}</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: -10 },
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  label: { fontSize: 12.5, fontWeight: '600', color: colors.text },
  input: { height: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 14, fontSize: 15, color: colors.text, backgroundColor: '#fff' },
  error: { fontSize: 13, color: palette.coralStrong, fontWeight: '600' },
  sent: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14, borderRadius: 12, backgroundColor: palette.tealTint, borderWidth: 1, borderColor: palette.tealTintBorder },
  sentText: { flex: 1, fontSize: 14, fontWeight: '600', color: palette.pricePillText },
  link: { fontSize: 14, fontWeight: '600', color: colors.link },
});

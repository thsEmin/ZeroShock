import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { UsernameField, useUsernameStatus } from './UsernameField';
import { PrimaryButton } from './ui';
import { useT } from '../i18n';
import { useSession } from '../lib/session';
import { chooseUsername } from '../lib/social';
import { useAppStore } from '../state/useAppStore';
import { useTheme } from '../theme';

/**
 * Signed-in accounts that still have a made-up username (older accounts, or a name taken
 * during sign-up) must pick one before going on, as on Instagram.
 */
export function UsernameGate() {
  const { session } = useSession();
  const needed = useAppStore((s) => !!session && s.usernameChosen === false);
  if (!needed) return null;
  return <GateModal />;
}

function GateModal() {
  const { t } = useT();
  const { colors } = useTheme();
  const { session } = useSession();
  const current = useAppStore((s) => s.username);
  const [value, setValue] = useState(current);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // The made-up name counts as free so people can simply keep it.
  const { status } = useUsernameStatus(value, current);
  const canSave = !busy && (status === 'available' || status === 'unknown');

  const save = async () => {
    if (!canSave) return;
    setBusy(true);
    setError(null);
    const result = await chooseUsername(value, session);
    setBusy(false);
    if (result === 'taken') setError(t('usernameTaken'));
    else if (result === 'failed') setError(t('authGenericError'));
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => {}}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
          <Text style={[styles.title, { color: colors.text }]}>{t('chooseUsernameTitle')}</Text>
          <Text style={[styles.body, { color: colors.textMuted }]}>{t('chooseUsernameBody')}</Text>
          <UsernameField
            value={value}
            onChangeText={(v) => { setValue(v); setError(null); }}
            ownUsername={current}
            error={error}
            onSubmitEditing={save}
          />
          <PrimaryButton label={t('save')} onPress={save} disabled={!canSave} tone="brand" />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(10,12,20,0.55)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  card: { width: '100%', maxWidth: 420, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, padding: 22, gap: 14 },
  title: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  body: { fontSize: 14, lineHeight: 20 },
});

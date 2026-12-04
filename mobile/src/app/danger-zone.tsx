import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Text, TextInput } from '../components/AppText';
import { Icon } from '../components/Icon';
import { Card, H1, Muted, Screen } from '../components/ui';
import { useT } from '../i18n';
import { deleteAccount, freezeAccount, hasPasswordIdentity, resetAccountData, verifySensitiveAction } from '../lib/auth';
import { showMessage } from '../lib/confirm';
import { useSession } from '../lib/session';
import { useTheme } from '../theme';

type ActionKind = 'reset' | 'freeze' | 'delete';

export default function DangerZone() {
  const { t } = useT();
  const { colors, palette, shadow, isDark } = useTheme();
  const { session } = useSession();

  const [activeAction, setActiveAction] = useState<ActionKind | null>(null);
  const [secret, setSecret] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const needsPassword = session ? hasPasswordIdentity(session.user) : false;

  const openConfirm = (kind: ActionKind) => {
    if (!session && (kind === 'freeze' || kind === 'delete')) {
      showMessage(t(kind === 'freeze' ? 'freezeAccount' : 'deleteAccount'), t('signInRequiredAction'), 'info');
      return;
    }
    setActiveAction(kind);
    setSecret('');
    setShowSecret(false);
    setErrorMsg(null);
  };

  const closeConfirm = () => {
    if (busy) return;
    setActiveAction(null);
    setSecret('');
    setErrorMsg(null);
  };

  const modalMeta = activeAction === 'reset'
    ? {
        title: t('resetDataTitle'),
        warning: t('resetDataBody'),
        confirmLabel: t('resetDataConfirm'),
        danger: false,
      }
    : activeAction === 'freeze'
      ? {
          title: t('freezeTitle'),
          warning: t('freezeBody'),
          confirmLabel: t('freezeConfirm'),
          danger: false,
        }
      : {
          title: t('deleteTitle'),
          warning: t('deleteBody'),
          confirmLabel: t('deleteConfirm'),
          danger: true,
        };

  const handleConfirm = async () => {
    if (!activeAction || busy) return;

    setErrorMsg(null);
    setBusy(true);

    try {
      if (session) {
        const verified = await verifySensitiveAction(secret);
        if (!verified.ok) {
          setErrorMsg(t(verified.errorKey));
          setBusy(false);
          return;
        }
      }

      if (activeAction === 'reset') {
        const ok = await resetAccountData();
        setBusy(false);
        if (!ok) {
          setErrorMsg(t('authGenericError'));
          return;
        }
        setActiveAction(null);
        setSecret('');
        showMessage(t('resetData'), t('resetDataDone'), 'success');
        return;
      }

      if (activeAction === 'freeze') {
        const ok = await freezeAccount();
        setBusy(false);
        if (!ok) {
          setErrorMsg(t('authGenericError'));
          return;
        }
        setActiveAction(null);
        setSecret('');
        router.replace('/login');
        showMessage(t('freezeAccount'), t('freezeDone'), 'info');
        return;
      }

      const ok = await deleteAccount();
      setBusy(false);
      if (!ok) {
        setErrorMsg(t('deleteFailed'));
        return;
      }
      setActiveAction(null);
      setSecret('');
      router.replace('/login');
      showMessage(t('deleteAccount'), t('deleteDone'), 'success');
    } catch {
      setBusy(false);
      setErrorMsg(t('authGenericError'));
    }
  };

  const confirmDisabled = busy || (Boolean(session) && secret.trim().length === 0);

  return (
    <Screen>
      <View style={styles.headerRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('back')}
          onPress={() => (router.canGoBack() ? router.back() : router.navigate('/profile'))}
          style={({ pressed }) => [styles.back, pressed && { opacity: 0.7 }]}
        >
          <Icon name="chevronLeft" size={22} color={colors.text} />
        </Pressable>
        <Muted>{t('profileTitle')}</Muted>
      </View>

      <View style={{ gap: 6 }}>
        <H1>{t('dangerZone')}</H1>
        <Muted>{t('dangerZoneSub')}</Muted>
      </View>

      <Card style={styles.noticeCard}>
        <Icon name="warning" size={18} color={palette.coralStrong} strokeWidth={1.8} />
        <Muted style={{ flex: 1 }}>{t('dangerWarningNote')}</Muted>
      </Card>

      <Card style={{ gap: 14 }}>
        <View style={styles.item}>
          <Icon name="swap" size={18} color={colors.textMuted} strokeWidth={1.8} />
          <View style={styles.itemBody}>
            <Text style={[styles.itemTitle, { color: colors.text }]}>{t('resetData')}</Text>
            <Muted>{t('resetDataDesc')}</Muted>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => openConfirm('reset')}
          style={({ pressed }) => [
            styles.btn,
            { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle, borderWidth: 1 },
            pressed && { opacity: 0.8 },
          ]}
        >
          <Text style={[styles.btnText, { color: colors.text }]}>{t('resetData')}</Text>
        </Pressable>
      </Card>

      <Card style={{ gap: 14 }}>
        <View style={styles.item}>
          <Icon name="moon" size={18} color={colors.textMuted} strokeWidth={1.8} />
          <View style={styles.itemBody}>
            <Text style={[styles.itemTitle, { color: colors.text }]}>{t('freezeAccount')}</Text>
            <Muted>{t('freezeAccountDesc')}</Muted>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => openConfirm('freeze')}
          style={({ pressed }) => [
            styles.btn,
            { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle, borderWidth: 1 },
            pressed && { opacity: 0.8 },
          ]}
        >
          <Text style={[styles.btnText, { color: colors.text }]}>{t('freezeAccount')}</Text>
        </Pressable>
      </Card>

      <Card style={{ gap: 14 }}>
        <View style={styles.item}>
          <Icon name="warning" size={18} color={palette.coralStrong} strokeWidth={1.8} />
          <View style={styles.itemBody}>
            <Text style={[styles.itemTitle, { color: palette.coralStrong }]}>{t('deleteAccount')}</Text>
            <Muted>{t('deleteAccountDesc')}</Muted>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => openConfirm('delete')}
          style={({ pressed }) => [
            styles.btn,
            { backgroundColor: palette.coralTint },
            pressed && { opacity: 0.8 },
          ]}
        >
          <Text style={[styles.btnText, { color: palette.coralStrong }]}>{t('deleteAccount')}</Text>
        </Pressable>
      </Card>

      <Modal visible={activeAction !== null} transparent animationType="fade" onRequestClose={closeConfirm}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={closeConfirm} />
          <View style={[styles.modalCard, shadow.card, { backgroundColor: isDark ? '#0A0A0D' : colors.surface, borderColor: colors.borderSubtle }]}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <Icon
                  name="warning"
                  size={18}
                  color={modalMeta.danger ? palette.coralStrong : colors.text}
                  strokeWidth={1.9}
                />
                <Text style={[styles.modalTitle, { color: modalMeta.danger ? palette.coralStrong : colors.text }]}>
                  {modalMeta.title}
                </Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={t('close')} onPress={closeConfirm} hitSlop={10}>
                <Icon name="close" size={18} color={colors.textMuted} />
              </Pressable>
            </View>

            <View style={[styles.warnBox, { backgroundColor: isDark ? '#14141A' : colors.surfaceSubtle, borderColor: colors.borderSubtle }]}>
              <Text style={[styles.warnText, { color: colors.textMuted }]}>{modalMeta.warning}</Text>
            </View>

            {session ? (
              <View style={{ gap: 6 }}>
                <Text style={[styles.inputLabel, { color: colors.textMuted }]}>
                  {needsPassword ? t('enterPasswordConfirm') : t('enterEmailConfirm')}
                </Text>
                <View
                  style={[
                    styles.inputRow,
                    {
                      backgroundColor: isDark ? '#14141A' : colors.surfaceSubtle,
                      borderColor: errorMsg ? palette.coralStrong : colors.borderSubtle,
                    },
                  ]}
                >
                  <TextInput
                    autoFocus
                    value={secret}
                    onChangeText={(v) => { setSecret(v); if (errorMsg) setErrorMsg(null); }}
                    secureTextEntry={needsPassword && !showSecret}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType={needsPassword ? 'default' : 'email-address'}
                    placeholder={needsPassword ? t('pwLogin') : (session.user.email ?? t('emailPh'))}
                    placeholderTextColor={colors.textMuted}
                    accessibilityLabel={needsPassword ? t('password') : t('email')}
                    style={[styles.input, { color: colors.text }]}
                  />
                  {needsPassword && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={showSecret ? t('hidePw') : t('showPw')}
                      onPress={() => setShowSecret((v) => !v)}
                      hitSlop={8}
                    >
                      <Icon name={showSecret ? 'eyeOff' : 'eye'} size={18} color={colors.textMuted} />
                    </Pressable>
                  )}
                </View>
              </View>
            ) : (
              <Muted>{t('guestBody')}</Muted>
            )}

            {errorMsg && <Text style={[styles.errorText, { color: palette.coralStrong }]}>{errorMsg}</Text>}

            <View style={styles.modalActions}>
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={closeConfirm}
                style={({ pressed }) => [
                  styles.actionBtn,
                  { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle, borderWidth: 1 },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Text style={[styles.btnText, { color: colors.text }]}>{t('cancel')}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={confirmDisabled}
                onPress={handleConfirm}
                style={({ pressed }) => [
                  styles.actionBtn,
                  {
                    backgroundColor: modalMeta.danger ? palette.coralStrong : isDark ? palette.lime : '#17161B',
                    opacity: confirmDisabled ? 0.45 : pressed ? 0.85 : 1,
                  },
                ]}
              >
                {busy ? (
                  <ActivityIndicator size="small" color={modalMeta.danger || !isDark ? '#FFFFFF' : '#17161B'} />
                ) : (
                  <Text
                    style={[
                      styles.btnText,
                      { color: modalMeta.danger || !isDark ? '#FFFFFF' : '#17161B' },
                    ]}
                  >
                    {modalMeta.confirmLabel}
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  back: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  noticeCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 14, paddingHorizontal: 14 },
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingTop: 2 },
  itemBody: { flex: 1, gap: 4 },
  itemTitle: { fontSize: 15.5, fontWeight: '700' },
  btn: { height: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontSize: 14, fontWeight: '700' },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
    gap: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    flex: 1,
  },
  warnBox: {
    borderRadius: 11,
    borderWidth: 1,
    padding: 12,
  },
  warnText: {
    fontSize: 13,
    lineHeight: 19,
  },
  inputLabel: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  inputRow: {
    height: 46,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 14.5,
    height: 46,
  },
  errorText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  actionBtn: {
    flex: 1,
    height: 44,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

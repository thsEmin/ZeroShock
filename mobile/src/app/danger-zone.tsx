import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Text } from '../components/AppText';
import { Icon } from '../components/Icon';
import { Card, H1, Muted, Screen } from '../components/ui';
import { useT } from '../i18n';
import { deleteAccount, freezeAccount } from '../lib/auth';
import { confirmAction, showMessage } from '../lib/confirm';
import { useSession } from '../lib/session';
import { useAppStore } from '../state/useAppStore';
import { useTheme } from '../theme';

export default function DangerZone() {
  const { t } = useT();
  const { colors, palette } = useTheme();
  const { session } = useSession();
  const clearUserData = useAppStore((s) => s.clearUserData);
  const [busy, setBusy] = useState(false);

  const handleResetData = () => {
    confirmAction(t('resetDataTitle'), t('resetDataBody'), t('cancel'), t('resetDataConfirm'), async () => {
      clearUserData();
      showMessage(t('resetData'), t('resetDataDone'), 'success');
    }, 'danger');
  };

  const handleFreezeAccount = () => {
    confirmAction(t('freezeTitle'), t('freezeBody'), t('cancel'), t('freezeConfirm'), async () => {
      setBusy(true);
      const ok = await freezeAccount();
      setBusy(false);
      if (ok) {
        router.replace('/login');
        showMessage(t('freezeAccount'), t('freezeDone'), 'info');
      } else {
        showMessage(t('freezeAccount'), t('authGenericError'), 'warning');
      }
    }, 'danger');
  };

  const handleDeleteAccount = () => {
    if (!session) {
      showMessage(t('deleteAccount'), t('guestBody'), 'info');
      return;
    }
    confirmAction(t('deleteTitle'), t('deleteBody'), t('cancel'), t('deleteConfirm'), async () => {
      setBusy(true);
      const ok = await deleteAccount();
      setBusy(false);
      if (ok) router.replace('/login');
      showMessage(t(ok ? 'deleteDone' : 'deleteFailed'), t(ok ? 'deleteConfirm' : 'authError'), ok ? 'success' : 'warning');
    }, 'danger');
  };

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

      <Card style={{ gap: 14 }}>
        <View style={styles.item}>
          <View style={[styles.iconBox, { backgroundColor: colors.surfaceSubtle }]}>
            <Icon name="swap" size={18} color={colors.textMuted} strokeWidth={1.8} />
          </View>
          <View style={styles.itemBody}>
            <Text style={[styles.itemTitle, { color: colors.text }]}>{t('resetData')}</Text>
            <Muted>{t('resetDataDesc')}</Muted>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={handleResetData}
          style={({ pressed }) => [
            styles.btn,
            { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle, borderWidth: 1 },
            pressed && { opacity: 0.8 },
          ]}
        >
          <Text style={[styles.btnText, { color: colors.text }]}>{t('resetDataConfirm')}</Text>
        </Pressable>
      </Card>

      <Card style={{ gap: 14 }}>
        <View style={styles.item}>
          <View style={[styles.iconBox, { backgroundColor: colors.surfaceSubtle }]}>
            <Icon name="moon" size={18} color={colors.textMuted} strokeWidth={1.8} />
          </View>
          <View style={styles.itemBody}>
            <Text style={[styles.itemTitle, { color: colors.text }]}>{t('freezeAccount')}</Text>
            <Muted>{t('freezeAccountDesc')}</Muted>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={handleFreezeAccount}
          style={({ pressed }) => [
            styles.btn,
            { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle, borderWidth: 1 },
            busy && { opacity: 0.5 },
            pressed && { opacity: 0.8 },
          ]}
        >
          <Text style={[styles.btnText, { color: colors.text }]}>{t('freezeConfirm')}</Text>
        </Pressable>
      </Card>

      <Card style={{ gap: 14, borderWidth: 1, borderColor: palette.coralTint }}>
        <View style={styles.item}>
          <View style={[styles.iconBox, { backgroundColor: palette.coralTint }]}>
            <Icon name="warning" size={18} color={palette.coralStrong} strokeWidth={1.8} />
          </View>
          <View style={styles.itemBody}>
            <Text style={[styles.itemTitle, { color: palette.coralStrong }]}>{t('deleteAccount')}</Text>
            <Muted>{t('deleteAccountDesc')}</Muted>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={handleDeleteAccount}
          style={({ pressed }) => [
            styles.btn,
            { backgroundColor: palette.coralTint },
            busy && { opacity: 0.5 },
            pressed && { opacity: 0.8 },
          ]}
        >
          <Text style={[styles.btnText, { color: palette.coralStrong }]}>{t('deleteConfirm')}</Text>
        </Pressable>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  back: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  iconBox: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  itemBody: { flex: 1, gap: 3 },
  itemTitle: { fontSize: 15.5, fontWeight: '700' },
  btn: { height: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontSize: 14, fontWeight: '700' },
});

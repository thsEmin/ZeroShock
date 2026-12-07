import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './AppText';
import { Icon, type IconName } from './Icon';
import { ModalCloseButton } from './ui';
import { openGuestPrompt } from './GuestAuth';
import type { PublicTravelerProfile } from '../data/badges';
import { useT, type StringKey } from '../i18n';
import { reportProfile, setProfileAction, type ProfileActionKind } from '../lib/social';
import { useSession } from '../lib/session';
import { showDialog } from '../lib/confirm';
import { useAppStore } from '../state/useAppStore';
import { useTheme } from '../theme';

type ReportReason = 'spam' | 'harassment' | 'impersonation' | 'inappropriate' | 'other';

const REPORT_REASONS: { value: ReportReason; label: StringKey }[] = [
  { value: 'spam', label: 'reportReasonSpam' },
  { value: 'harassment', label: 'reportReasonHarassment' },
  { value: 'impersonation', label: 'reportReasonImpersonation' },
  { value: 'inappropriate', label: 'reportReasonInappropriate' },
  { value: 'other', label: 'reportReasonOther' },
];

/** Small, neutral profile menu with confirmed and persisted safety actions. */
export function ProfileActionsMenu({ target }: { target: PublicTravelerProfile }) {
  const { t, tf } = useT();
  const { colors, isDark } = useTheme();
  const { session } = useSession();
  const insets = useSafeAreaInsets();
  const blocked = useAppStore((s) => s.blockedUsernames.includes(target.username));
  const restricted = useAppStore((s) => s.restrictedUsernames.includes(target.username));
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason | null>(null);

  const requireAccount = () => {
    if (session) return true;
    openGuestPrompt('save');
    return false;
  };

  const runAction = (kind: ProfileActionKind) => {
    const enabled = kind === 'block' ? !blocked : !restricted;
    const label = kind === 'block'
      ? enabled ? t('blockProfile') : t('unblockProfile')
      : enabled ? t('restrictProfile') : t('unrestrictProfile');
    setMenuOpen(false);
    if (!requireAccount()) return;
    showDialog({
      tone: kind === 'block' && enabled ? 'danger' : 'warning',
      title: t(enabled ? 'profileActionConfirmTitle' : 'profileActionUndoTitle'),
      message: tf(enabled ? 'profileActionConfirmBody' : 'profileActionUndoBody', { name: label, username: target.username }),
      cancelLabel: t('cancel'),
      confirmLabel: t('confirmBtn'),
      dismissible: true,
      onConfirm: async () => {
        const ok = await setProfileAction(target, kind, enabled, session);
        showDialog({
          tone: ok ? 'success' : 'danger',
          title: t(ok ? 'profileActionSuccessTitle' : 'profileActionFailedTitle'),
          message: t(ok
            ? kind === 'block'
              ? enabled ? 'profileBlockedFeedback' : 'profileUnblockedFeedback'
              : enabled ? 'profileRestrictedFeedback' : 'profileUnrestrictedFeedback'
            : 'profileActionFailedBody'),
        });
      },
    });
  };

  const beginReport = () => {
    setMenuOpen(false);
    if (!requireAccount()) return;
    setReason(null);
    setReportOpen(true);
  };

  const confirmReport = () => {
    if (!reason) return;
    setReportOpen(false);
    const selectedReason = reason;
    showDialog({
      tone: 'warning',
      title: t('reportProfileTitle'),
      message: tf('reportProfileConfirm', {
        username: target.username,
        reason: t(REPORT_REASONS.find((item) => item.value === selectedReason)!.label),
      }),
      cancelLabel: t('cancel'),
      confirmLabel: t('reportAction'),
      dismissible: true,
      onConfirm: async () => {
        const ok = await reportProfile(target, selectedReason, session);
        showDialog({
          tone: ok ? 'success' : 'danger',
          title: t(ok ? 'reportSentTitle' : 'profileActionFailedTitle'),
          message: t(ok ? 'reportSentBody' : 'profileActionFailedBody'),
        });
      },
    });
  };

  const menuItems: { label: string; icon: IconName; onPress: () => void }[] = [
    { label: t('reportProfileTitle'), icon: 'warning', onPress: beginReport },
    { label: blocked ? t('unblockProfile') : t('blockProfile'), icon: 'user', onPress: () => runAction('block') },
    { label: restricted ? t('unrestrictProfile') : t('restrictProfile'), icon: 'shield', onPress: () => runAction('restrict') },
  ];

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('profileActions')}
        accessibilityState={{ expanded: menuOpen }}
        onPress={() => setMenuOpen(true)}
        hitSlop={8}
        style={({ pressed }) => [
          styles.trigger,
          { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
          pressed && { opacity: 0.75 },
        ]}
      >
        <Icon name="moreVertical" size={18} color={colors.text} strokeWidth={2.2} />
      </Pressable>

      <Modal visible={menuOpen} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setMenuOpen(false)}>
        <View style={styles.overlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setMenuOpen(false)}
            accessibilityRole="button"
            accessibilityLabel={t('close')}
          />
          <View
            style={[
              styles.menu,
              {
                top: insets.top + 50,
                backgroundColor: isDark ? '#0A0A0D' : '#FFFFFF',
                borderColor: isDark ? '#383841' : '#C9CBD3',
              },
            ]}
          >
            {menuItems.map((item, index) => (
              <Pressable
                key={item.label}
                accessibilityRole="button"
                onPress={item.onPress}
                style={({ pressed }) => [
                  styles.menuItem,
                  index < menuItems.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
                  pressed && { opacity: 0.65 },
                ]}
              >
                <Icon name={item.icon} size={17} color={colors.text} strokeWidth={1.9} />
                <Text style={[styles.menuLabel, { color: colors.text }]}>{item.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>

      <Modal visible={reportOpen} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setReportOpen(false)}>
        <View style={styles.reportOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setReportOpen(false)} />
          <View style={[styles.reportCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.reportHeader}>
              <Text style={[styles.reportTitle, { color: colors.text }]}>{t('reportProfileTitle')}</Text>
              <ModalCloseButton onPress={() => setReportOpen(false)} />
            </View>
            <Text style={[styles.reportSub, { color: colors.textMuted }]}>
              {tf('reportProfilePrompt', { username: target.username })}
            </Text>
            <View style={styles.reasonList}>
              {REPORT_REASONS.map((item) => {
                const selected = reason === item.value;
                return (
                  <Pressable
                    key={item.value}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    onPress={() => setReason(item.value)}
                    style={({ pressed }) => [
                      styles.reasonRow,
                      { borderColor: selected ? colors.text : colors.borderSubtle },
                      pressed && { opacity: 0.72 },
                    ]}
                  >
                    <View style={[styles.radio, { borderColor: selected ? colors.text : colors.textMuted }]}>
                      {selected && <View style={[styles.radioDot, { backgroundColor: colors.text }]} />}
                    </View>
                    <Text style={[styles.reasonLabel, { color: colors.text }]}>{t(item.label)}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Pressable
              accessibilityRole="button"
              disabled={!reason}
              onPress={confirmReport}
              style={({ pressed }) => [
                styles.reportButton,
                { backgroundColor: colors.actionFill, opacity: !reason ? 0.45 : pressed ? 0.8 : 1 },
              ]}
            >
              <Text style={[styles.reportButtonText, { color: colors.onFill }]}>{t('continueBtn')}</Text>
              <Icon name="arrowRight" size={18} color={colors.onFill} strokeWidth={2.1} />
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: { width: 38, height: 38, borderRadius: 19, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  overlay: { flex: 1 },
  menu: { position: 'absolute', right: 16, width: 236, borderWidth: 1, borderRadius: 14, overflow: 'hidden', elevation: 12 },
  menuItem: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 15 },
  menuLabel: { flex: 1, fontSize: 13.5, fontWeight: '600' },
  reportOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 22, backgroundColor: 'rgba(0,0,0,0.52)' },
  reportCard: { width: '100%', maxWidth: 380, borderWidth: 1, borderRadius: 22, padding: 20, gap: 13 },
  reportHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  reportTitle: { fontSize: 18, fontWeight: '800' },
  reportSub: { fontSize: 13, lineHeight: 19 },
  reasonList: { gap: 7 },
  reasonRow: { minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, paddingHorizontal: 11 },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 9, height: 9, borderRadius: 5 },
  reasonLabel: { fontSize: 13, fontWeight: '600' },
  reportButton: { minHeight: 48, borderRadius: 999, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 18, paddingRight: 8 },
  reportButtonText: { fontSize: 14, fontWeight: '800' },
});

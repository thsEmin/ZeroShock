import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { Icon, type IconName } from './Icon';
import { useT } from '../i18n';
import { useDialogStore, type DialogTone } from '../state/useDialogStore';
import { radius, useTheme } from '../theme';

/** Global ZeroShock-styled confirmation and informational modal host. */
export function AppDialogHost() {
  const { t } = useT();
  const { colors, palette, shadow, isDark } = useTheme();
  const current = useDialogStore((s) => s.current);
  const close = useDialogStore((s) => s.close);
  const [busy, setBusy] = useState(false);

  const dismissible = current?.dismissible ?? !current?.cancelLabel;

  useEffect(() => {
    if (Platform.OS !== 'web' || !current || !dismissible || busy) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        current.onCancel?.();
        close();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [current, dismissible, busy, close]);

  if (!current) return null;

  const toneMeta: Record<DialogTone, { icon: IconName; bg: string; border: string; fg: string; btnBg: string; btnFg: string }> = {
    info: { icon: 'info', bg: palette.tealTint, border: palette.tealTintBorder, fg: palette.tealStrong, btnBg: colors.actionFill, btnFg: colors.onFill },
    success: { icon: 'check', bg: palette.tealTint, border: palette.tealTintBorder, fg: palette.tealStrong, btnBg: colors.actionFill, btnFg: colors.onFill },
    mail: { icon: 'mail', bg: palette.tealTint, border: palette.tealTintBorder, fg: palette.tealStrong, btnBg: colors.actionFill, btnFg: colors.onFill },
    warning: { icon: 'warning', bg: palette.coralTint, border: palette.coralTintBorder, fg: palette.coralStrong, btnBg: colors.actionFill, btnFg: colors.onFill },
    danger: { icon: 'warning', bg: palette.coralTint, border: palette.coralTintBorder, fg: palette.coralStrong, btnBg: colors.solidDangerBg, btnFg: '#FFFFFF' },
  };

  const tone = current.tone ?? 'info';
  const meta = toneMeta[tone];
  const confirmLabel = current.confirmLabel ?? t('okBtn');

  const handleCancel = () => {
    if (busy) return;
    const cb = current.onCancel;
    close();
    cb?.();
  };

  const handleConfirm = async () => {
    if (busy) return;
    const cb = current.onConfirm;
    if (!cb) {
      close();
      return;
    }
    setBusy(true);
    try {
      await cb();
    } finally {
      setBusy(false);
      // Close only if this dialog is still the active one (callback may have opened a follow-up dialog).
      if (useDialogStore.getState().current === current) close();
    }
  };

  const handleSecondary = async () => {
    if (busy || !current.secondaryAction) return;
    const cb = current.secondaryAction.onPress;
    if (!cb) return;
    setBusy(true);
    try {
      await cb();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={dismissible ? handleCancel : () => {}}>
      <View style={[styles.overlay, { backgroundColor: isDark ? 'rgba(0, 0, 0, 0.72)' : 'rgba(0, 0, 0, 0.45)' }]}>
        <Pressable
          accessible={false}
          style={StyleSheet.absoluteFill}
          onPress={dismissible ? handleCancel : undefined}
        />
        <View
          style={[
            styles.card,
            shadow.card,
            { backgroundColor: colors.surface, borderColor: colors.border, shadowOpacity: isDark ? 0.45 : 0.16, shadowRadius: 24, elevation: 10 },
          ]}
          accessibilityViewIsModal
          accessibilityRole="alert"
        >
          <View style={styles.header}>
            <View style={[styles.badge, { backgroundColor: meta.bg, borderColor: meta.border }]}>
              <Icon name={meta.icon} size={22} color={meta.fg} strokeWidth={2.2} />
            </View>
            {dismissible && !busy && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('close')}
                onPress={handleCancel}
                hitSlop={8}
                style={[styles.closeBtn, { backgroundColor: palette.pricePillBg }]}
              >
                <Icon name="close" size={18} color={colors.textMuted} strokeWidth={2.2} />
              </Pressable>
            )}
          </View>

          <View style={styles.body}>
            <Text style={[styles.title, { color: colors.text }]}>{current.title}</Text>
            <Text style={[styles.message, { color: colors.textMuted }]}>{current.message}</Text>
          </View>

          {current.secondaryAction && (
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={handleSecondary}
              style={({ pressed }) => [styles.secondaryLink, { opacity: busy ? 0.5 : pressed ? 0.75 : 1 }]}
            >
              <Text style={[styles.secondaryLinkText, { color: colors.link }]}>{current.secondaryAction.label}</Text>
            </Pressable>
          )}

          <View style={styles.actions}>
            {current.cancelLabel && (
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={handleCancel}
                style={({ pressed }) => [
                  styles.cancelBtn,
                  { borderColor: colors.border, backgroundColor: colors.surfaceSubtle, opacity: busy ? 0.5 : pressed ? 0.8 : 1 },
                ]}
              >
                <Text style={[styles.cancelText, { color: colors.text }]}>{current.cancelLabel}</Text>
              </Pressable>
            )}
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={handleConfirm}
              style={({ pressed }) => [styles.confirmBtn, { backgroundColor: meta.btnBg, opacity: busy ? 0.75 : pressed ? 0.88 : 1 }]}
            >
              {busy ? (
                <ActivityIndicator color={meta.btnFg} size="small" />
              ) : (
                <Text style={[styles.confirmText, { color: meta.btnFg }]}>{confirmLabel}</Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  card: { width: '100%', maxWidth: 400, borderRadius: 20, borderWidth: 1, padding: 20, gap: 14 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  badge: { width: 46, height: 46, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  closeBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  body: { gap: 6 },
  title: { fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
  message: { fontSize: 14.5, lineHeight: 21 },
  secondaryLink: { alignSelf: 'flex-start', paddingVertical: 4 },
  secondaryLinkText: { fontSize: 13.5, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 2 },
  cancelBtn: { flex: 1, height: 46, borderRadius: radius.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  cancelText: { fontSize: 15, fontWeight: '600' },
  confirmBtn: { flex: 1, height: 46, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  confirmText: { fontSize: 15, fontWeight: '700' },
});

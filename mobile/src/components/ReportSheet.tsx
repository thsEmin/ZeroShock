import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from './AppText';
import { Icon } from './Icon';
import { ModalCloseButton } from './ui';
import { openGuestPrompt } from './GuestAuth';
import { useT, type StringKey } from '../i18n';
import { submitReport, type ReportReason, type ReportTarget } from '../lib/moderation';
import { useSession } from '../lib/session';
import { showDialog } from '../lib/confirm';
import { useTheme } from '../theme';

const REASONS: { value: ReportReason; label: StringKey }[] = [
  { value: 'spam', label: 'reportReasonSpam' },
  { value: 'harassment', label: 'reportReasonHarassment' },
  { value: 'hate', label: 'reportReasonHate' },
  { value: 'sexual', label: 'reportReasonSexual' },
  { value: 'violence', label: 'reportReasonViolence' },
  { value: 'scam', label: 'reportReasonScam' },
  { value: 'other', label: 'reportReasonOther' },
];

const TITLE: Record<ReportTarget, StringKey> = { post: 'reportPost', comment: 'reportComment', dm: 'reportMessage' };

type Props = {
  /** What to report; null keeps the sheet closed. */
  target: { type: ReportTarget; id: string } | null;
  onClose: () => void;
};

/** Pick-a-reason sheet for reporting a post, comment or received message. */
export function ReportSheet(props: Props) {
  // A new key per target gives every report a fresh form.
  return <ReportForm key={props.target ? `${props.target.type}:${props.target.id}` : 'closed'} {...props} />;
}

function ReportForm({ target, onClose }: Props) {
  const { t } = useT();
  const { colors } = useTheme();
  const { session } = useSession();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);

  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  // Guests are asked to sign in instead.
  useEffect(() => {
    if (!target) return;
    if (!session) {
      closeRef.current();
      openGuestPrompt('save');
    }
  }, [target, session]);

  const send = async () => {
    if (!target || !reason || busy) return;
    setBusy(true);
    const result = await submitReport(target.type, target.id, reason, details, session);
    setBusy(false);
    onClose();
    showDialog({
      tone: result === 'failed' || result === 'limit' ? 'danger' : 'success',
      title: t(result === 'failed' || result === 'limit' ? 'profileActionFailedTitle' : 'reportSentTitle'),
      message: t(
        result === 'ok' ? 'reportSentBody'
          : result === 'duplicate' ? 'reportAlready'
            : result === 'limit' ? 'reportLimit'
              : 'profileActionFailedBody',
      ),
    });
  };

  return (
    <Modal visible={!!target && !!session} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel={t('close')} />
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>{target ? t(TITLE[target.type]) : ''}</Text>
            <ModalCloseButton onPress={onClose} />
          </View>
          <Text style={[styles.sub, { color: colors.textMuted }]}>{t('reportWhy')}</Text>
          <ScrollView style={{ maxHeight: 330 }} contentContainerStyle={styles.list}>
            {REASONS.map((item) => {
              const selected = reason === item.value;
              return (
                <Pressable
                  key={item.value}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  onPress={() => setReason(item.value)}
                  style={({ pressed }) => [
                    styles.row,
                    { borderColor: selected ? colors.text : colors.borderSubtle },
                    pressed && { opacity: 0.72 },
                  ]}
                >
                  <View style={[styles.radio, { borderColor: selected ? colors.text : colors.textMuted }]}>
                    {selected && <View style={[styles.radioDot, { backgroundColor: colors.text }]} />}
                  </View>
                  <Text style={[styles.label, { color: colors.text }]}>{t(item.label)}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <TextInput
            value={details}
            onChangeText={setDetails}
            placeholder={t('reportDetailsPh')}
            placeholderTextColor={colors.textMuted}
            maxLength={500}
            multiline
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceSubtle }]}
          />
          <Pressable
            accessibilityRole="button"
            disabled={!reason || busy}
            onPress={() => void send()}
            style={({ pressed }) => [
              styles.button,
              { backgroundColor: colors.actionFill, opacity: !reason || busy ? 0.45 : pressed ? 0.8 : 1 },
            ]}
          >
            <Text style={[styles.buttonText, { color: colors.onFill }]}>{t('reportSend')}</Text>
            <Icon name="send" size={17} color={colors.onFill} strokeWidth={2.1} />
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 22, backgroundColor: 'rgba(0,0,0,0.52)' },
  card: { width: '100%', maxWidth: 380, borderWidth: 1, borderRadius: 22, padding: 20, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 18, fontWeight: '800' },
  sub: { fontSize: 13, lineHeight: 19 },
  list: { gap: 7 },
  row: { minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, paddingHorizontal: 11 },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 9, height: 9, borderRadius: 5 },
  label: { fontSize: 13, fontWeight: '600' },
  input: { minHeight: 64, maxHeight: 120, borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, padding: 10, fontSize: 13, textAlignVertical: 'top' },
  button: { minHeight: 48, borderRadius: 999, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 18, paddingRight: 14 },
  buttonText: { fontSize: 14, fontWeight: '800' },
});

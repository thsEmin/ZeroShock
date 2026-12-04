import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Text, TextInput } from './AppText';
import { Icon } from './Icon';
import { RichPostText } from './PostCard';
import { Muted } from './ui';
import type { CommunityPost, PostComment } from '../data/communityPosts';
import { useT } from '../i18n';
import { formatRelativeTime } from '../lib/communitySync';
import { useTheme } from '../theme';

type Props = {
  visible: boolean;
  post: CommunityPost | null;
  comments: PostComment[];
  onClose: () => void;
  onSubmitComment: (content: string) => Promise<void>;
  onPressHashtag?: (tag: string) => void;
};

/** Modal sheet for viewing and adding comments on a Community post. */
export function CommentsModal({
  visible,
  post,
  comments,
  onClose,
  onSubmitComment,
  onPressHashtag,
}: Props) {
  const { t, lang } = useT();
  const { colors, palette } = useTheme();
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSend = async () => {
    if (!draft.trim() || busy) return;
    setBusy(true);
    try {
      await onSubmitComment(draft.trim());
      setDraft('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('close')}
        />
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>
              {t('commentsTitle')} ({comments.length})
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('close')}
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: colors.surfaceSubtle }]}
            >
              <Icon name="close" size={16} color={colors.textMuted} strokeWidth={2.2} />
            </Pressable>
          </View>

          {post && (
            <View style={[styles.postSnippet, { backgroundColor: colors.surfaceSubtle }]}>
              <Text style={[styles.snippetAuthor, { color: colors.text }]} numberOfLines={1}>
                {post.authorName} · @{post.authorUsername}
              </Text>
              <Text style={[styles.snippetBody, { color: colors.textMuted }]} numberOfLines={2}>
                {post.content}
              </Text>
            </View>
          )}

          {comments.length === 0 ? (
            <View style={styles.emptyBox}>
              <Muted>{t('noCommentsYet')}</Muted>
            </View>
          ) : (
            <ScrollView style={styles.scroll} contentContainerStyle={{ gap: 10 }} keyboardShouldPersistTaps="handled">
              {comments.map((c, idx) => (
                <View
                  key={c.id}
                  style={[
                    styles.commentRow,
                    idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.borderSubtle, paddingTop: 10 },
                  ]}
                >
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      onClose();
                      router.push(`/u?username=${encodeURIComponent(c.authorUsername)}`);
                    }}
                  >
                    <Text style={[styles.commentAuthor, { color: colors.text }]}>
                      {c.authorName}{' '}
                      <Text style={{ color: palette.tealStrong, fontWeight: '600' }}>@{c.authorUsername}</Text>
                      <Text style={{ color: colors.textMuted, fontWeight: '500' }}>
                        {' '}· {formatRelativeTime(c.createdAt, lang)}
                      </Text>
                    </Text>
                  </Pressable>
                  <RichPostText
                    text={c.content}
                    onPressHashtag={(tag) => {
                      onClose();
                      onPressHashtag?.(tag);
                    }}
                    style={{ fontSize: 13.5, lineHeight: 19 }}
                  />
                </View>
              ))}
            </ScrollView>
          )}

          <View style={[styles.inputRow, { borderTopColor: colors.borderSubtle }]}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder={t('commentPh')}
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.surfaceSubtle, color: colors.text, borderColor: colors.border }]}
              maxLength={1000}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('commentBtn')}
              disabled={!draft.trim() || busy}
              onPress={() => void handleSend()}
              style={({ pressed }) => [
                styles.sendBtn,
                { backgroundColor: palette.royalBlue, opacity: !draft.trim() || busy ? 0.45 : pressed ? 0.85 : 1 },
              ]}
            >
              <Icon name="send" size={16} color="#FFFFFF" strokeWidth={2.2} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(10, 12, 20, 0.58)', justifyContent: 'center', padding: 18 },
  card: { borderRadius: 24, padding: 18, borderWidth: StyleSheet.hairlineWidth, gap: 12, width: '100%', maxWidth: 460, maxHeight: '82%', alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 17, fontWeight: '800' },
  closeBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  postSnippet: { borderRadius: 12, padding: 10, gap: 3 },
  snippetAuthor: { fontSize: 12.5, fontWeight: '700' },
  snippetBody: { fontSize: 12.5, lineHeight: 17 },
  emptyBox: { paddingVertical: 28, alignItems: 'center' },
  scroll: { maxHeight: 320 },
  commentRow: { gap: 4 },
  commentAuthor: { fontSize: 13, fontWeight: '700' },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  input: { flex: 1, height: 42, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12, fontSize: 13.5 },
  sendBtn: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});

import { useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, TextInput } from './AppText';
import { Icon } from './Icon';
import { RichPostText } from './PostCard';
import { ReportSheet } from './ReportSheet';
import { ModalCloseButton, Muted } from './ui';
import type { CommunityPost, PostComment } from '../data/communityPosts';
import { useT } from '../i18n';
import { formatRelativeTime } from '../lib/communitySync';
import { isReportable } from '../lib/moderation';
import { normalizeUsername } from '../lib/publicProfileSync';
import { useTheme } from '../theme';

const SHEET_HEIGHT = 560;

type Props = {
  visible: boolean;
  post: CommunityPost | null;
  comments: PostComment[];
  ownerUsername: string;
  likedCommentIds: string[];
  onClose: () => void;
  onSubmitComment: (content: string, parentCommentId?: string | null) => Promise<void>;
  onLikeComment: (comment: PostComment) => void;
  onDeleteComment: (comment: PostComment) => void;
  onPressHashtag?: (tag: string) => void;
};

/** Bottom-sheet Comments drawer sliding up from below and swipeable downward to dismiss. */
export function CommentsModal({
  visible,
  post,
  comments,
  ownerUsername,
  likedCommentIds,
  onClose,
  onSubmitComment,
  onLikeComment,
  onDeleteComment,
  onPressHashtag,
}: Props) {
  const { t, lang } = useT();
  const { colors, palette } = useTheme();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<PostComment | null>(null);
  const [busy, setBusy] = useState(false);

  const [translateY] = useState(() => new Animated.Value(SHEET_HEIGHT));
  const [backdropOpacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!visible) return;
    translateY.setValue(SHEET_HEIGHT);
    backdropOpacity.setValue(0);
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: 0,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start();
  }, [visible, translateY, backdropOpacity]);

  const closeSheet = () => {
    setReplyTo(null);
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: SHEET_HEIGHT,
        duration: 190,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 160,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start(() => onClose());
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, g) => g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderMove: (_, g) => {
          if (g.dy > 0) translateY.setValue(g.dy);
        },
        onPanResponderRelease: (_, g) => {
          if (g.dy > 75 || g.vy > 0.7) {
            closeSheet();
          } else {
            Animated.spring(translateY, {
              toValue: 0,
              useNativeDriver: Platform.OS !== 'web',
              bounciness: 4,
            }).start();
          }
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [translateY]
  );

  const handleSend = async () => {
    if (!draft.trim() || busy) return;
    setBusy(true);
    try {
      await onSubmitComment(draft.trim(), replyTo?.id ?? null);
      setDraft('');
      setReplyTo(null);
    } finally {
      setBusy(false);
    }
  };

  const me = normalizeUsername(ownerUsername);
  const isPostOwner = post ? normalizeUsername(post.authorUsername) === me : false;
  const [reporting, setReporting] = useState<{ type: 'comment'; id: string } | null>(null);

  const { topLevel, repliesByParent } = useMemo(() => {
    const top: PostComment[] = [];
    const byParent = new Map<string, PostComment[]>();
    const ids = new Set(comments.map((c) => c.id));
    for (const c of comments) {
      if (c.parentCommentId && ids.has(c.parentCommentId)) {
        const list = byParent.get(c.parentCommentId);
        if (list) list.push(c);
        else byParent.set(c.parentCommentId, [c]);
      } else {
        top.push(c);
      }
    }
    return { topLevel: top, repliesByParent: byParent };
  }, [comments]);

  const renderComment = (c: PostComment, isReply = false) => {
    const isLiked = likedCommentIds.includes(c.id);
    const canDelete = isPostOwner || normalizeUsername(c.authorUsername) === me;
    const initials =
      c.authorName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() ?? '')
        .join('') || 'U';
    const likes = c.likesCount ?? 0;

    return (
      <View
        key={c.id}
        style={[
          styles.commentRow,
          isReply && [styles.replyRow, { borderLeftColor: colors.border }],
        ]}
      >
        <View style={styles.commentHead}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              closeSheet();
              router.push(`/u?username=${encodeURIComponent(c.authorUsername)}`);
            }}
            style={({ pressed }) => [styles.authorBtn, pressed && { opacity: 0.75 }]}
          >
            <View style={[styles.avatar, isReply && styles.avatarSm, { backgroundColor: colors.surfaceSubtle }]}>
              {c.authorAvatarUrl ? (
                <Image source={{ uri: c.authorAvatarUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
              ) : (
                <Text style={[styles.initials, isReply && { fontSize: 10 }, { color: colors.text }]}>{initials}</Text>
              )}
            </View>
            <Text style={[styles.commentAuthor, { color: colors.text }]} numberOfLines={1}>
              {c.authorName}
            </Text>
            <Text style={[styles.timeText, { color: colors.textMuted }]}>
              · {formatRelativeTime(c.createdAt, lang)}
            </Text>
          </Pressable>

          {normalizeUsername(c.authorUsername) !== me && isReportable(c.id) && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('reportComment')}
              onPress={() => setReporting({ type: 'comment', id: c.id })}
              hitSlop={6}
              style={({ pressed }) => [styles.iconMiniBtn, pressed && { opacity: 0.7 }]}
            >
              <Icon name="warning" size={13.5} color={colors.textMuted} strokeWidth={1.9} />
            </Pressable>
          )}
          {canDelete && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('deleteCommentLabel')}
              onPress={() => onDeleteComment(c)}
              hitSlop={6}
              style={({ pressed }) => [styles.iconMiniBtn, pressed && { opacity: 0.7 }]}
            >
              <Icon name="trash" size={14} color="#E70000" strokeWidth={1.9} />
            </Pressable>
          )}
        </View>

        <View style={styles.commentBodyWrap}>
          <RichPostText
            text={c.content}
            onPressHashtag={(tag) => {
              closeSheet();
              onPressHashtag?.(tag);
            }}
            style={{ fontSize: 13.5, lineHeight: 19 }}
          />
          <View style={styles.commentActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('likeBtn')}
              onPress={() => onLikeComment(c)}
              hitSlop={6}
              style={({ pressed }) => [styles.commentActionBtn, pressed && { opacity: 0.72 }]}
            >
              <Icon
                name="heart"
                size={13.5}
                color={isLiked ? '#E70000' : colors.textMuted}
                fill={isLiked ? '#E70000' : 'none'}
                strokeWidth={1.9}
              />
              {likes > 0 && (
                <Text style={[styles.commentActionText, { color: isLiked ? '#E70000' : colors.textMuted }]}>
                  {likes}
                </Text>
              )}
            </Pressable>

            {!isReply && (
              <Pressable
                accessibilityRole="button"
                onPress={() => setReplyTo(c)}
                hitSlop={6}
                style={({ pressed }) => [styles.commentActionBtn, pressed && { opacity: 0.72 }]}
              >
                <Text style={[styles.commentActionText, { color: colors.textMuted }]}>{t('replyBtn')}</Text>
              </Pressable>
            )}
          </View>
        </View>

        {(repliesByParent.get(c.id) ?? []).map((reply) => renderComment(reply, true))}
      </View>
    );
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={closeSheet}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.root}>
        <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={closeSheet}
            accessibilityRole="button"
            accessibilityLabel={t('close')}
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.borderSubtle,
              paddingBottom: Math.max(insets.bottom + 12, 16),
              transform: [{ translateY }],
            },
          ]}
        >
          <View {...panResponder.panHandlers} style={styles.dragZone}>
            <View style={[styles.grabHandle, { backgroundColor: colors.border }]} />
            <View style={styles.header}>
              <Text style={[styles.title, { color: colors.text }]}>
                {t('commentsTitle')} ({comments.length})
              </Text>
              <ModalCloseButton onPress={closeSheet} style={styles.closeBtn} />
            </View>
          </View>

          {comments.length === 0 ? (
            <View style={styles.emptyBox}>
              <Muted>{t('noCommentsYet')}</Muted>
            </View>
          ) : (
            <ScrollView style={styles.scroll} contentContainerStyle={{ gap: 14, paddingBottom: 8 }} keyboardShouldPersistTaps="handled">
              {topLevel.map((c) => renderComment(c, false))}
            </ScrollView>
          )}

          {replyTo && (
            <View style={[styles.replyBar, { backgroundColor: colors.surfaceSubtle }]}>
              <Text style={{ flex: 1, fontSize: 12, color: colors.textMuted }} numberOfLines={1}>
                {t('replyingToPrefix')} <Text style={{ fontWeight: '700', color: colors.text }}>{replyTo.authorName}</Text>
              </Text>
              <Pressable onPress={() => setReplyTo(null)} hitSlop={6}>
                <Icon name="close" size={14} color={colors.textMuted} />
              </Pressable>
            </View>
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
        </Animated.View>
      </KeyboardAvoidingView>
      <ReportSheet target={reporting} onClose={() => setReporting(null)} />
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(10, 12, 20, 0.56)',
  },
  sheet: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: 0,
    paddingHorizontal: 18,
    paddingTop: 10,
    gap: 10,
    maxHeight: '82%',
  },
  dragZone: { gap: 10, paddingBottom: 4 },
  grabHandle: { width: 42, height: 4, borderRadius: 2, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 17, fontWeight: '800' },
  closeBtn: {},
  emptyBox: { paddingVertical: 36, alignItems: 'center' },
  scroll: { maxHeight: 370 },
  commentRow: { gap: 6 },
  replyRow: { marginLeft: 32, paddingLeft: 10, borderLeftWidth: 2, marginTop: 6 },
  commentHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  authorBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  avatar: { overflow: 'hidden', width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  avatarSm: { width: 24, height: 24, borderRadius: 8 },
  initials: { fontSize: 11.5, fontWeight: '800' },
  commentAuthor: { fontSize: 13.5, fontWeight: '700', flexShrink: 1 },
  timeText: { fontSize: 11.5, fontWeight: '500' },
  iconMiniBtn: { padding: 4 },
  commentBodyWrap: { paddingLeft: 38, gap: 6 },
  commentActions: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  commentActionBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  commentActionText: { fontSize: 12, fontWeight: '700' },
  replyBar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  input: { flex: 1, height: 42, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12, fontSize: 13.5 },
  sendBtn: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});

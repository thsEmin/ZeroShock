import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Text } from './AppText';
import { FollowButton } from './FollowButton';
import { ReportSheet } from './ReportSheet';
import { openGuestPrompt } from './GuestAuth';
import { Icon } from './Icon';
import { Card } from './ui';
import type { PublicTravelerProfile } from '../data/badges';
import type { CommunityPost } from '../data/communityPosts';
import { useT } from '../i18n';
import { formatRelativeTime } from '../lib/communitySync';
import { relationshipFrom, setProfileAction } from '../lib/social';
import { isReportable } from '../lib/moderation';
import { useSession } from '../lib/session';
import { showDialog } from '../lib/confirm';
import { useAppStore } from '../state/useAppStore';
import { useTheme } from '../theme';

type TokenPart = { type: 'text' | 'hashtag' | 'mention'; value: string };

/** Splits text into plain text, #hashtag, and @mention segments cleanly. */
export function parseRichTokens(text: string): TokenPart[] {
  const regex = /(#[\p{L}\p{N}_]+|@[a-zA-Z0-9_.]+)/gu;
  const parts: TokenPart[] = [];
  let lastIndex = 0;
  for (const match of text.matchAll(regex)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      parts.push({ type: 'text', value: text.slice(lastIndex, idx) });
    }
    const token = match[0];
    if (token.startsWith('#')) {
      parts.push({ type: 'hashtag', value: token });
    } else {
      parts.push({ type: 'mention', value: token });
    }
    lastIndex = idx + token.length;
  }
  if (lastIndex < text.length) {
    parts.push({ type: 'text', value: text.slice(lastIndex) });
  }
  return parts;
}

/** Renders post or comment text with clickable #hashtags and @mentions. */
export function RichPostText({
  text,
  onPressHashtag,
  style,
}: {
  text: string;
  onPressHashtag?: (tag: string) => void;
  style?: object;
}) {
  const { colors, palette } = useTheme();
  const tokens = parseRichTokens(text);
  const tagColor = palette.tealStrong;

  return (
    <Text style={[{ fontSize: 14.5, lineHeight: 21, color: colors.text }, style]}>
      {tokens.map((tok, idx) => {
        if (tok.type === 'hashtag') {
          const cleanTag = tok.value.slice(1).toLowerCase();
          return (
            <Text
              key={`${idx}-${tok.value}`}
              onPress={() => onPressHashtag?.(cleanTag)}
              style={{ color: palette.royalBlue, fontWeight: '700' }}
            >
              {tok.value}
            </Text>
          );
        }
        if (tok.type === 'mention') {
          const cleanUser = tok.value.slice(1).toLowerCase().replace(/\.+$/, '');
          return (
            <Text
              key={`${idx}-${tok.value}`}
              onPress={() => router.push(`/u?username=${encodeURIComponent(cleanUser)}`)}
              style={{ color: tagColor, fontWeight: '700' }}
            >
              {tok.value}
            </Text>
          );
        }
        return <Text key={idx}>{tok.value}</Text>;
      })}
    </Text>
  );
}

type Props = {
  post: CommunityPost;
  liked: boolean;
  reposted: boolean;
  saved: boolean;
  onLike: () => void;
  onComment: () => void;
  onRepost: () => void;
  onSave: () => void;
  onShare: () => void;
  onPressHashtag?: (tag: string) => void;
  profileRepostStyle?: boolean;
  /** The poll choice this person already picked (locks the poll into results view). */
  pollVote?: string | null;
  onPollVote?: (optionId: string) => void;
};

/** LinkedIn-style Community feed card with optional image, #tags, @mentions, conditional Follow, and actions. */
export function PostCard({
  post,
  liked,
  reposted,
  saved,
  onLike,
  onComment,
  onRepost,
  onSave,
  onShare,
  onPressHashtag,
  profileRepostStyle = false,
  pollVote = null,
  onPollVote,
}: Props) {
  const { t, tf, lang } = useT();
  const { colors, palette } = useTheme();
  const { session } = useSession();
  const relation = useAppStore((s) => relationshipFrom(s, post.authorUsername));
  const [menuOpen, setMenuOpen] = useState(false);
  const [reporting, setReporting] = useState<{ type: 'post'; id: string } | null>(null);
  const canReport = relation !== 'self' && isReportable(post.id);

  const showFollowBtn =
    relation !== 'self' && relation !== 'following' && relation !== 'friends';

  const authorTarget: PublicTravelerProfile = {
    id: post.authorId,
    username: post.authorUsername,
    fullName: post.authorName,
    bio: '',
    interests: post.interests,
    bannerColor: 'ocean',
    avatarUrl: post.authorAvatarUrl ?? null,
    showTravelHistory: true,
    travelHistory: [],
    unlockedBadges: [],
    followersCount: 0,
    followingCount: 0,
    isPrivate: post.authorIsPrivate === true,
  };

  const initials =
    post.authorName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || 'U';

  const openAuthor = () => {
    router.push(`/u?username=${encodeURIComponent(post.authorUsername)}`);
  };

  const blockAuthor = () => {
    setMenuOpen(false);
    if (!session) {
      openGuestPrompt('save');
      return;
    }
    showDialog({
      tone: 'danger',
      title: t('profileActionConfirmTitle'),
      message: tf('profileActionConfirmBody', { name: t('blockProfile'), username: post.authorUsername }),
      cancelLabel: t('cancel'),
      confirmLabel: t('confirmBtn'),
      dismissible: true,
      onConfirm: async () => {
        const ok = await setProfileAction(authorTarget, 'block', true, session);
        showDialog({
          tone: ok ? 'success' : 'danger',
          title: t(ok ? 'profileActionSuccessTitle' : 'profileActionFailedTitle'),
          message: t(ok ? 'profileBlockedFeedback' : 'profileActionFailedBody'),
        });
      },
    });
  };

  // Poll posts show choice buttons until this person answers, then the vote split.
  const poll = post.pollOptions && post.pollOptions.length >= 2 ? post.pollOptions : null;
  const pollTotal = poll ? poll.reduce((sum, o) => sum + o.votes, 0) : 0;
  const pollLocked = !!pollVote;

  return (
    <Card style={styles.card}>
      {!!post.repostedByUsername && (
        <View
          style={[
            styles.repostBanner,
            profileRepostStyle && {
              paddingBottom: 10,
              borderBottomWidth: StyleSheet.hairlineWidth,
              borderBottomColor: colors.borderSubtle,
              marginBottom: 0,
            },
          ]}
        >
          <Icon name="repeat" size={13} color={colors.textMuted} strokeWidth={2} />
          {profileRepostStyle ? (
            <Text style={[styles.repostText, { color: colors.textMuted }]} numberOfLines={1}>
              <Text style={{ color: colors.text, fontWeight: '700' }}>@{post.repostedByUsername}</Text>
              {' '}{t('repostedByPrefix')}
            </Text>
          ) : (
            <Text style={[styles.repostText, { color: colors.textMuted }]} numberOfLines={1}>
              @{post.repostedByUsername} {t('repostedByPrefix')}
            </Text>
          )}
        </View>
      )}

      <View style={styles.authorRow}>
        <Pressable
          accessibilityRole="button"
          onPress={openAuthor}
          style={({ pressed }) => [styles.authorMain, pressed && { opacity: 0.78 }]}
        >
          <View style={[styles.avatar, { backgroundColor: colors.surfaceSubtle }]}>
            {post.authorAvatarUrl ? (
              <Image source={{ uri: post.authorAvatarUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
            ) : (
              <Text style={[styles.avatarText, { color: colors.text }]}>{initials}</Text>
            )}
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
            <View style={styles.nameLine}>
              <Text style={[styles.authorName, { color: colors.text }]} numberOfLines={1}>
                {post.authorName}
              </Text>
              {post.authorIsPrivate && (
                <Icon name="lock" size={12} color={colors.textMuted} strokeWidth={2} />
              )}
            </View>
            <Text style={[styles.meta, { color: colors.textMuted }]} numberOfLines={1}>
              @{post.authorUsername} · {formatRelativeTime(post.createdAt, lang)}
            </Text>
          </View>
        </Pressable>

        {showFollowBtn && <FollowButton target={authorTarget} size="sm" showUserPlus />}
        {canReport && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('postActions')}
            onPress={() => setMenuOpen(true)}
            hitSlop={8}
            style={({ pressed }) => [styles.moreBtn, pressed && { opacity: 0.6 }]}
          >
            <Icon name="moreVertical" size={17} color={colors.textMuted} strokeWidth={2} />
          </Pressable>
        )}
      </View>

      {post.isHidden && (
        <View style={[styles.hiddenNotice, { backgroundColor: colors.surfaceSubtle }]}>
          <Icon name="eyeOff" size={14} color={colors.textMuted} strokeWidth={2} />
          <Text style={[styles.hiddenText, { color: colors.textMuted }]}>{t('postHiddenNotice')}</Text>
        </View>
      )}

      <RichPostText text={post.content} onPressHashtag={onPressHashtag} />

      {!!post.imageUrl && (
        <View style={[styles.imageWrap, { backgroundColor: colors.surfaceSubtle }]}>
          <Image
            source={typeof post.imageUrl === 'string' ? { uri: post.imageUrl } : post.imageUrl}
            style={styles.postImage}
            contentFit="cover"
          />
        </View>
      )}

      {!!poll && (
        <View style={styles.pollWrap}>
          {poll.map((opt) => {
            const chosen = pollVote === opt.id;
            const pct = pollTotal > 0 ? Math.round((opt.votes / pollTotal) * 100) : 0;
            if (!pollLocked) {
              return (
                <Pressable
                  key={opt.id}
                  accessibilityRole="button"
                  accessibilityLabel={opt.text}
                  onPress={() => onPollVote?.(opt.id)}
                  style={({ pressed }) => [
                    styles.pollOptionBtn,
                    { borderColor: colors.border, backgroundColor: colors.surfaceSubtle },
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Text style={[styles.pollOptionText, { color: colors.text }]} numberOfLines={2}>
                    {opt.text}
                  </Text>
                </Pressable>
              );
            }
            return (
              <View
                key={opt.id}
                style={[
                  styles.pollResultRow,
                  { borderColor: chosen ? palette.royalBlue : colors.borderSubtle },
                ]}
              >
                <View
                  style={[
                    styles.pollResultBar,
                    { width: `${pct}%`, backgroundColor: chosen ? palette.royalBlue : colors.surfaceSubtle },
                  ]}
                />
                <View style={styles.pollResultContent}>
                  <Text style={[styles.pollOptionText, { color: chosen ? '#FFFFFF' : colors.text }]} numberOfLines={2}>
                    {opt.text}
                  </Text>
                  <Text style={[styles.pollPct, { color: chosen ? '#FFFFFF' : colors.textMuted }]}>{pct}%</Text>
                </View>
              </View>
            );
          })}
          <Text style={[styles.pollTotal, { color: colors.textMuted }]}>
            {tf('pollVotesCount', { count: pollTotal })}
          </Text>
        </View>
      )}

      <View style={[styles.actionsRow, { borderTopColor: colors.borderSubtle }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('likeBtn')}
          onPress={onLike}
          style={({ pressed }) => [styles.actionBtn, pressed && { opacity: 0.72 }]}
        >
          <Icon
            name="heart"
            size={17}
            color={liked ? '#E70000' : colors.textMuted}
            fill={liked ? '#E70000' : 'none'}
            strokeWidth={1.85}
          />
          <Text style={[styles.actionCount, { color: liked ? '#E70000' : colors.textMuted }]}>
            {post.likesCount > 0 ? post.likesCount : ''}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('commentBtn')}
          onPress={onComment}
          style={({ pressed }) => [styles.actionBtn, pressed && { opacity: 0.72 }]}
        >
          <Icon name="messageCircle" size={17} color={colors.textMuted} strokeWidth={1.85} />
          <Text style={[styles.actionCount, { color: colors.textMuted }]}>
            {post.commentsCount > 0 ? post.commentsCount : ''}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('repostBtn')}
          onPress={onRepost}
          style={({ pressed }) => [styles.actionBtn, pressed && { opacity: 0.72 }]}
        >
          <Icon
            name="repeat"
            size={17}
            color={reposted ? palette.royalBlue : colors.textMuted}
            strokeWidth={reposted ? 2.2 : 1.85}
          />
          <Text style={[styles.actionCount, { color: reposted ? palette.royalBlue : colors.textMuted }]}>
            {post.repostsCount > 0 ? post.repostsCount : ''}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={saved ? t('savedBtn') : t('saveBtn')}
          onPress={onSave}
          style={({ pressed }) => [styles.actionBtn, pressed && { opacity: 0.72 }]}
        >
          <Icon
            name="bookmark"
            size={17}
            color={saved ? palette.tealStrong : colors.textMuted}
            fill={saved ? palette.tealStrong : 'none'}
            strokeWidth={1.85}
          />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('shareBtn')}
          onPress={onShare}
          style={({ pressed }) => [styles.actionBtn, pressed && { opacity: 0.72 }]}
        >
          <Icon name="share" size={16.5} color={colors.textMuted} strokeWidth={1.85} />
        </Pressable>
      </View>

      {canReport && (
        <Modal visible={menuOpen} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setMenuOpen(false)}>
          <View style={styles.menuOverlay}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setMenuOpen(false)} accessibilityRole="button" accessibilityLabel={t('close')} />
            <View style={[styles.menu, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setMenuOpen(false);
                  setReporting({ type: 'post', id: post.id });
                }}
                style={({ pressed }) => [styles.menuItem, { borderBottomColor: colors.border }, pressed && { opacity: 0.65 }]}
              >
                <Icon name="warning" size={17} color={colors.text} strokeWidth={1.9} />
                <Text style={[styles.menuLabel, { color: colors.text }]}>{t('reportPost')}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={blockAuthor}
                style={({ pressed }) => [styles.menuItem, { borderBottomWidth: 0 }, pressed && { opacity: 0.65 }]}
              >
                <Icon name="user" size={17} color="#E70000" strokeWidth={1.9} />
                <Text style={[styles.menuLabel, { color: '#E70000' }]}>{tf('blockAuthor', { username: post.authorUsername })}</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      )}
      <ReportSheet target={reporting} onClose={() => setReporting(null)} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12, padding: 15 },
  repostBanner: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: -4 },
  repostText: { fontSize: 12, fontWeight: '600' },
  authorRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  authorMain: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 42, height: 42, borderRadius: 13, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 14, fontWeight: '800' },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  authorName: { fontSize: 14.5, fontWeight: '700' },
  meta: { fontSize: 12, fontWeight: '500' },
  imageWrap: { width: '100%', height: 210, borderRadius: 14, overflow: 'hidden' },
  postImage: { width: '100%', height: '100%' },
  pollWrap: { gap: 8 },
  pollOptionBtn: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 14 },
  pollOptionText: { fontSize: 14, fontWeight: '600' },
  pollResultRow: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    justifyContent: 'center',
    minHeight: 44,
  },
  pollResultBar: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  pollResultContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 11,
    paddingHorizontal: 14,
  },
  pollPct: { fontSize: 13.5, fontWeight: '800' },
  pollTotal: { fontSize: 12.5, fontWeight: '600', marginTop: 2 },
  actionsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 4, paddingHorizontal: 6 },
  actionCount: { fontSize: 12.5, fontWeight: '700' },
  moreBtn: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginRight: -6 },
  hiddenNotice: { flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7 },
  hiddenText: { flex: 1, fontSize: 12, fontWeight: '600' },
  menuOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 28, backgroundColor: 'rgba(0,0,0,0.35)' },
  menu: { width: '100%', maxWidth: 320, borderWidth: 1, borderRadius: 16, overflow: 'hidden' },
  menuItem: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 16, borderBottomWidth: StyleSheet.hairlineWidth },
  menuLabel: { flex: 1, fontSize: 14, fontWeight: '600' },
});

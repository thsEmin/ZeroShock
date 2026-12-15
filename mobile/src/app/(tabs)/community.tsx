import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Text, TextInput } from '../../components/AppText';
import { AccountStatusBanner } from '../../components/AccountStatusBanner';
import { CommentsModal } from '../../components/CommentsModal';
import { CreatePostModal } from '../../components/CreatePostModal';
import { openGuestPrompt } from '../../components/GuestAuth';
import { Icon } from '../../components/Icon';
import { PostCard } from '../../components/PostCard';
import { SharePostModal } from '../../components/SharePostModal';
import { Card, Chip, EmptyState, Screen } from '../../components/ui';
import { TRAVELER_INTERESTS } from '../../data/badges';
import type { CommunityPost } from '../../data/communityPosts';
import { pick, useT } from '../../i18n';
import {
  addPostComment,
  createCommunityPost,
  deletePostComment,
  sendDirectMessage,
  toggleLikeComment,
  toggleLikePost,
  toggleRepostPost,
  toggleSavePost,
  useCommunityFeed,
  useCommunityNotifications,
  useDirectMessages,
  voteOnPoll,
} from '../../lib/communitySync';
import { useOwnerPublicProfile } from '../../lib/publicProfileSync';
import { useSession } from '../../lib/session';
import { useAppStore } from '../../state/useAppStore';
import { useTheme } from '../../theme';

type FeedTab = 'all' | 'following' | 'saved';

const TOPIC_HASHTAGS = ['yaponiya', 'bakı', 'mətbəx', 'marşrut', 'mədəniyyət', 'foto'];

/** LinkedIn-style Community tab with top-left Discover, center Search, Notifications bell, and DM Chat. */
export default function CommunityScreen() {
  const { t, lang } = useT();
  const { colors, palette } = useTheme();
  const { session } = useSession();
  const ownerProfile = useOwnerPublicProfile(session);
  const isGuest = useAppStore((s) => s.guest && !session);
  const followingUsernames = useAppStore((s) => s.followingUsernames);

  const {
    posts,
    likedPostIds,
    repostedPostIds,
    savedPostIds,
    likedCommentIds,
    userPollVotes,
    getCommentsForPost,
  } = useCommunityFeed(session);
  const { unreadCount: unreadNotifs } = useCommunityNotifications(session);
  const { unreadCount: unreadDms } = useDirectMessages(session);

  const [query, setQuery] = useState('');
  const [feedTab, setFeedTab] = useState<FeedTab>('all');
  const [composerOpen, setComposerOpen] = useState(false);
  const [commentPostId, setCommentPostId] = useState<string | null>(null);
  const [sharePost, setSharePost] = useState<CommunityPost | null>(null);

  const initials =
    ownerProfile.fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || 'U';

  const requireSignedIn = (): boolean => {
    if (isGuest) {
      openGuestPrompt('save');
      return false;
    }
    return true;
  };

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const cleanQ = q.replace(/^[#@]+/, '');
    return posts.filter((p) => {
      if (feedTab === 'following') {
        const isMine = p.authorUsername.toLowerCase() === ownerProfile.username.toLowerCase();
        if (!isMine && !followingUsernames.includes(p.authorUsername.toLowerCase())) {
          return false;
        }
      } else if (feedTab === 'saved') {
        if (!savedPostIds.includes(p.id)) return false;
      }

      if (!q) return true;
      const inContent = p.content.toLowerCase().includes(q);
      const inTags = p.hashtags.some((h) => h.includes(cleanQ));
      const inMentions = p.mentions.some((m) => m.includes(cleanQ));
      const inAuthor =
        p.authorName.toLowerCase().includes(q) || p.authorUsername.toLowerCase().includes(cleanQ);
      const inInterests = p.interests.some((id) => {
        if (id.includes(cleanQ)) return true;
        const preset = TRAVELER_INTERESTS.find((x) => x.id === id);
        return preset ? pick(preset.label, lang).toLowerCase().includes(cleanQ) : false;
      });
      return inContent || inTags || inMentions || inAuthor || inInterests;
    });
  }, [posts, query, feedTab, ownerProfile.username, followingUsernames, savedPostIds, lang]);

  const activeCommentPost = useMemo(
    () => (commentPostId ? posts.find((p) => p.id === commentPostId) ?? null : null),
    [posts, commentPostId]
  );

  const filterTag = (tag: string) => {
    setFeedTab('all');
    setQuery((prev) => (prev.toLowerCase() === `#${tag}` ? '' : `#${tag}`));
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Screen width="feed">
        {/* Top bar: Left user+, Center search, Right notifications + chat */}
        <View style={styles.topHeader}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('communityTitle')}
            onPress={() => router.push('/discover')}
            style={({ pressed }) => [
              styles.headerIconBtn,
              { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle },
              pressed && { opacity: 0.78 },
            ]}
          >
            <Icon name="userPlus" size={19} color={colors.text} strokeWidth={1.85} />
          </Pressable>

          <View
            style={[
              styles.searchBox,
              { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle },
            ]}
          >
            <Icon name="search" size={15} color={colors.textMuted} strokeWidth={1.9} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={t('communitySearchPh')}
              placeholderTextColor={colors.textMuted}
              style={[styles.searchInput, { color: colors.text }]}
              autoCapitalize="none"
            />
            {!!query && (
              <Pressable onPress={() => setQuery('')} hitSlop={6}>
                <Icon name="close" size={14} color={colors.textMuted} />
              </Pressable>
            )}
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('communityNotifsTitle')}
            onPress={() => router.push('/community-notifications')}
            style={({ pressed }) => [
              styles.headerIconBtn,
              { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle },
              pressed && { opacity: 0.78 },
            ]}
          >
            <Icon name="bell" size={19} color={colors.text} strokeWidth={1.85} />
            {unreadNotifs > 0 && (
              <View style={[styles.badgeCount, { backgroundColor: palette.royalBlue }]}>
                <Text style={styles.badgeCountText}>{unreadNotifs > 9 ? '9+' : unreadNotifs}</Text>
              </View>
            )}
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('messagesTitle')}
            onPress={() => router.push('/messages')}
            style={({ pressed }) => [
              styles.headerIconBtn,
              { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle },
              pressed && { opacity: 0.78 },
            ]}
          >
            <Icon name="chat" size={19} color={colors.text} strokeWidth={1.85} />
            {unreadDms > 0 && (
              <View style={[styles.badgeCount, { backgroundColor: palette.lime }]}>
                <Text style={[styles.badgeCountText, { color: '#17161B' }]}>
                  {unreadDms > 9 ? '9+' : unreadDms}
                </Text>
              </View>
            )}
          </Pressable>
        </View>

        <AccountStatusBanner />

        {/* Compose prompt bar */}
        <Card style={styles.composeCard}>
          <View style={styles.composeRow}>
            <View style={[styles.composeAvatar, { backgroundColor: colors.surfaceSubtle }]}>
              {ownerProfile.avatarUrl ? (
                <Image source={{ uri: ownerProfile.avatarUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
              ) : (
                <Text style={[styles.composeInitials, { color: colors.text }]}>{initials}</Text>
              )}
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                if (requireSignedIn()) setComposerOpen(true);
              }}
              style={({ pressed }) => [
                styles.composeInputBtn,
                { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle },
                pressed && { opacity: 0.8 },
              ]}
            >
              <Text style={[styles.composePlaceholder, { color: colors.textMuted }]} numberOfLines={1}>
                {t('composePrompt')}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('newPostTitle')}
              onPress={() => {
                if (requireSignedIn()) setComposerOpen(true);
              }}
              style={({ pressed }) => [
                styles.composePlusBtn,
                { backgroundColor: palette.royalBlue },
                pressed && { opacity: 0.82 },
              ]}
            >
              <Icon name="plus" size={18} color="#FFFFFF" strokeWidth={2.3} />
            </Pressable>
          </View>
        </Card>

        {/* Feed scope + hashtag / interest filters */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersRow}>
          <Chip label={t('feedAll')} on={feedTab === 'all' && !query} onPress={() => { setFeedTab('all'); setQuery(''); }} />
          <Chip label={t('feedFollowing')} on={feedTab === 'following'} onPress={() => setFeedTab('following')} />
          <Chip
            label={`${t('feedSaved')}${savedPostIds.length > 0 ? ` (${savedPostIds.length})` : ''}`}
            on={feedTab === 'saved'}
            onPress={() => setFeedTab('saved')}
          />
          {TOPIC_HASHTAGS.map((tag) => (
            <Chip
              key={tag}
              label={`#${tag}`}
              on={query.trim().toLowerCase() === `#${tag}`}
              onPress={() => filterTag(tag)}
            />
          ))}
        </ScrollView>

        {filteredPosts.length === 0 ? (
          <EmptyState icon="users" message={t('noPostsFound')} />
        ) : (
          <View style={{ gap: 12 }}>
            {filteredPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                liked={likedPostIds.includes(post.id)}
                reposted={repostedPostIds.includes(post.id)}
                saved={savedPostIds.includes(post.id)}
                onLike={() => {
                  if (requireSignedIn()) void toggleLikePost(post, session);
                }}
                onComment={() => {
                  setCommentPostId(post.id);
                }}
                onRepost={() => {
                  if (requireSignedIn()) void toggleRepostPost(post, session);
                }}
                onSave={() => {
                  if (requireSignedIn()) void toggleSavePost(post, session);
                }}
                onShare={() => setSharePost(post)}
                onPressHashtag={filterTag}
                pollVote={userPollVotes[post.id] ?? null}
                onPollVote={(optionId) => {
                  if (requireSignedIn()) void voteOnPoll(post, optionId, session);
                }}
              />
            ))}
          </View>
        )}

        <View style={{ height: 64 }} />
      </Screen>

      <CreatePostModal
        visible={composerOpen}
        ownerUsername={ownerProfile.username}
        ownerFullName={ownerProfile.fullName}
        onClose={() => setComposerOpen(false)}
        onPublish={async (payload) => {
          await createCommunityPost(payload, ownerProfile, session);
        }}
      />

      <CommentsModal
        visible={Boolean(activeCommentPost)}
        post={activeCommentPost}
        comments={activeCommentPost ? getCommentsForPost(activeCommentPost.id) : []}
        ownerUsername={ownerProfile.username}
        likedCommentIds={likedCommentIds}
        onClose={() => setCommentPostId(null)}
        onSubmitComment={async (text, parentCommentId) => {
          if (!activeCommentPost || !requireSignedIn()) return;
          await addPostComment(activeCommentPost, text, ownerProfile, session, parentCommentId);
        }}
        onLikeComment={(c) => {
          if (requireSignedIn()) void toggleLikeComment(c, session);
        }}
        onDeleteComment={(c) => {
          if (!activeCommentPost || !requireSignedIn()) return;
          void deletePostComment(activeCommentPost, c, session);
        }}
        onPressHashtag={filterTag}
      />

      <SharePostModal
        visible={Boolean(sharePost)}
        post={sharePost}
        ownerUsername={ownerProfile.username}
        onClose={() => setSharePost(null)}
        onSendInApp={async (recipient, post) => {
          if (!requireSignedIn()) return;
          await sendDirectMessage({ recipient, content: '', sharedPost: post }, ownerProfile, session);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  topHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 13,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  searchBox: {
    flex: 1,
    height: 40,
    borderRadius: 13,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  searchInput: { flex: 1, fontSize: 13.5, height: '100%' },
  badgeCount: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeCountText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  composeCard: { padding: 12 },
  composeRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  composeAvatar: { width: 38, height: 38, borderRadius: 12, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  composeInitials: { fontSize: 13, fontWeight: '800' },
  composeInputBtn: { flex: 1, height: 38, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, justifyContent: 'center', paddingHorizontal: 12 },
  composePlaceholder: { fontSize: 13, fontWeight: '500' },
  composePlusBtn: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  filtersRow: { flexDirection: 'row', gap: 8, paddingVertical: 2 },
});

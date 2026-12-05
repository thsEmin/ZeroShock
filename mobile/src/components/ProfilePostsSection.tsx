import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Text } from './AppText';
import { CommentsModal } from './CommentsModal';
import { openGuestPrompt } from './GuestAuth';
import { Icon } from './Icon';
import { PostCard } from './PostCard';
import { SharePostModal } from './SharePostModal';
import { Card, Muted } from './ui';
import type { CommunityPost } from '../data/communityPosts';
import { useT } from '../i18n';
import {
  addPostComment,
  deletePostComment,
  sendDirectMessage,
  toggleLikeComment,
  toggleLikePost,
  toggleRepostPost,
  toggleSavePost,
  useCommunityFeed,
} from '../lib/communitySync';
import { useOwnerPublicProfile } from '../lib/publicProfileSync';
import { useSession } from '../lib/session';
import { useAppStore } from '../state/useAppStore';
import { useTheme } from '../theme';

/** Renders a list of interactive PostCards alongside Comment & Share modals. */
export function InteractivePostList({
  items,
  postsById,
  likedPostIds,
  repostedPostIds,
  savedPostIds,
  likedCommentIds,
  getCommentsForPost,
  ownerProfile,
  session,
  isGuest,
}: {
  items: CommunityPost[];
  postsById: Map<string, CommunityPost>;
  likedPostIds: string[];
  repostedPostIds: string[];
  savedPostIds: string[];
  likedCommentIds: string[];
  getCommentsForPost: ReturnType<typeof useCommunityFeed>['getCommentsForPost'];
  ownerProfile: ReturnType<typeof useOwnerPublicProfile>;
  session: ReturnType<typeof useSession>['session'];
  isGuest: boolean;
}) {
  const [commentPostId, setCommentPostId] = useState<string | null>(null);
  const [sharePost, setSharePost] = useState<CommunityPost | null>(null);

  const requireSignedIn = () => {
    if (isGuest) {
      openGuestPrompt('save');
      return false;
    }
    return true;
  };

  const activeCommentPost = commentPostId ? postsById.get(commentPostId) ?? null : null;

  return (
    <>
      <View style={styles.stack}>
        {items.map((post) => (
          <PostCard
            key={`${post.id}:${post.repostedByUsername ?? 'authored'}`}
            post={post}
            liked={likedPostIds.includes(post.id)}
            reposted={repostedPostIds.includes(post.id)}
            saved={savedPostIds.includes(post.id)}
            onLike={() => {
              if (requireSignedIn()) void toggleLikePost(post, session);
            }}
            onComment={() => setCommentPostId(post.id)}
            onRepost={() => {
              if (requireSignedIn()) void toggleRepostPost(post, session);
            }}
            onSave={() => {
              if (requireSignedIn()) void toggleSavePost(post, session);
            }}
            onShare={() => {
              if (requireSignedIn()) setSharePost(post);
            }}
            onPressHashtag={() => router.push('/community')}
          />
        ))}
      </View>

      <CommentsModal
        visible={Boolean(activeCommentPost)}
        post={activeCommentPost}
        comments={activeCommentPost ? getCommentsForPost(activeCommentPost.id) : []}
        ownerUsername={ownerProfile.username}
        likedCommentIds={likedCommentIds}
        onClose={() => setCommentPostId(null)}
        onSubmitComment={async (text, parentCommentId) => {
          if (!activeCommentPost) return;
          if (!requireSignedIn()) return;
          await addPostComment(activeCommentPost, text, ownerProfile, session, parentCommentId);
        }}
        onLikeComment={(comment) => {
          if (requireSignedIn()) void toggleLikeComment(comment, session);
        }}
        onDeleteComment={(comment) => {
          if (!activeCommentPost || !requireSignedIn()) return;
          void deletePostComment(activeCommentPost, comment, session);
        }}
        onPressHashtag={() => {
          setCommentPostId(null);
          router.push('/community');
        }}
      />

      <SharePostModal
        visible={Boolean(sharePost)}
        post={sharePost}
        ownerUsername={ownerProfile.username}
        onClose={() => setSharePost(null)}
        onSendInApp={async (recipient, targetPost) => {
          await sendDirectMessage(
            { recipient, content: '', sharedPost: targetPost },
            ownerProfile,
            session
          );
        }}
      />
    </>
  );
}

/** Displays the user's single latest post/repost on their profile and a "Daha çox" button to view all. */
export function ProfilePostsSection({
  username,
  displayName,
}: {
  username: string;
  displayName: string;
}) {
  const { t } = useT();
  const { colors, shadow } = useTheme();
  const { session } = useSession();
  const isGuest = useAppStore((s) => s.guest && !session);
  const ownerProfile = useOwnerPublicProfile(session);
  const {
    posts,
    likedPostIds,
    repostedPostIds,
    savedPostIds,
    likedCommentIds,
    getCommentsForPost,
    getPostsForUser,
  } = useCommunityFeed(session);

  const userPosts = useMemo(
    () => getPostsForUser(username, displayName),
    [getPostsForUser, username, displayName]
  );

  const postsById = useMemo(() => new Map(posts.map((p) => [p.id, p])), [posts]);

  if (userPosts.length === 0) {
    return (
      <Card style={{ gap: 8 }}>
        <View style={styles.headerRow}>
          <Text style={[styles.secTitle, { color: colors.text }]}>{t('userPostsTitle')}</Text>
          <Muted>0</Muted>
        </View>
        <Muted>{t('noUserPosts')}</Muted>
      </Card>
    );
  }

  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <Text style={[styles.secTitle, { color: colors.text }]}>{t('userPostsTitle')}</Text>
        <Muted>{userPosts.length}</Muted>
      </View>

      <InteractivePostList
        items={[userPosts[0]]}
        postsById={postsById}
        likedPostIds={likedPostIds}
        repostedPostIds={repostedPostIds}
        savedPostIds={savedPostIds}
        likedCommentIds={likedCommentIds}
        getCommentsForPost={getCommentsForPost}
        ownerProfile={ownerProfile}
        session={session}
        isGuest={isGuest}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('seeMorePosts')}
        onPress={() => router.push(`/user-posts?username=${encodeURIComponent(username)}`)}
        style={({ pressed }) => [
          styles.moreBtn,
          shadow.card,
          { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
          pressed && { opacity: 0.78 },
        ]}
      >
        <Text style={[styles.moreBtnText, { color: colors.link }]}>{t('seeMorePosts')}</Text>
        <Icon name="arrowRight" size={16} color={colors.link} strokeWidth={2.2} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  stack: { gap: 12 },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  secTitle: { fontSize: 16, fontWeight: '700' },
  moreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  moreBtnText: { fontSize: 14, fontWeight: '700' },
});

import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Text } from '../components/AppText';
import { Icon } from '../components/Icon';
import { InteractivePostList } from '../components/ProfilePostsSection';
import { Card, EmptyState, H2, LoadingScreen, Muted, Screen } from '../components/ui';
import type { PublicTravelerProfile } from '../data/badges';
import { useT } from '../i18n';
import { useCommunityFeed } from '../lib/communitySync';
import {
  fetchPublicProfileByUsername,
  normalizeUsername,
  useOwnerPublicProfile,
} from '../lib/publicProfileSync';
import { useSession } from '../lib/session';
import { useAppStore } from '../state/useAppStore';
import { useTheme } from '../theme';

/** Displays all posts and reposts of a user stacked vertically, ordered newest first. */
export default function UserPostsScreen() {
  const { username: rawParam } = useLocalSearchParams<{ username?: string }>();
  const { t } = useT();
  const { colors } = useTheme();
  const { session } = useSession();
  const isGuest = useAppStore((s) => s.guest && !session);
  const followingUsernames = useAppStore((s) => s.followingUsernames);
  const blockedUsernames = useAppStore((s) => s.blockedUsernames);
  const ownerProfile = useOwnerPublicProfile(session);
  const {
    posts,
    likedPostIds,
    repostedPostIds,
    savedPostIds,
    likedCommentIds,
    userPollVotes,
    getCommentsForPost,
    getPostsForUser,
  } = useCommunityFeed(session);

  const targetUsername = normalizeUsername(rawParam ?? ownerProfile.username);
  const isOwner = targetUsername === normalizeUsername(ownerProfile.username);
  const [loaded, setLoaded] = useState<{ key: string; profile: PublicTravelerProfile | null } | null>(null);

  useEffect(() => {
    if (isOwner || !targetUsername) return;
    let cancelled = false;
    fetchPublicProfileByUsername(targetUsername, ownerProfile).then((p) => {
      if (!cancelled) setLoaded({ key: targetUsername, profile: p });
    });
    return () => {
      cancelled = true;
    };
  }, [isOwner, targetUsername, ownerProfile]);

  const loading = !isOwner && Boolean(targetUsername) && loaded?.key !== targetUsername;
  const profile = isOwner ? ownerProfile : loaded?.key === targetUsername ? loaded.profile : null;

  const userPosts = useMemo(
    () => getPostsForUser(targetUsername, profile?.fullName),
    [getPostsForUser, targetUsername, profile?.fullName]
  );
  const postsById = useMemo(() => new Map(posts.map((p) => [p.id, p])), [posts]);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace(isOwner ? '/profile' : `/u?username=${encodeURIComponent(targetUsername)}`);
  };

  if (loading) return <LoadingScreen />;

  const isFollowing = followingUsernames.includes(targetUsername);
  const isBlocked = blockedUsernames.includes(targetUsername);
  const locked = !isOwner && profile?.isPrivate === true && !isFollowing;

  return (
    <Screen>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('back')}
          onPress={goBack}
          style={({ pressed }) => [
            styles.backBtn,
            { backgroundColor: colors.surfaceSubtle },
            pressed && { opacity: 0.72 },
          ]}
        >
          <Icon name="chevronLeft" size={20} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <H2>{t('userPostsTitle')}</H2>
          <Text numberOfLines={1} style={{ fontSize: 13, color: colors.textMuted }}>
            {profile?.fullName ? `${profile.fullName} · @${targetUsername}` : `@${targetUsername}`}
          </Text>
        </View>
      </View>

      {locked || isBlocked ? (
        <Card style={styles.lockedCard}>
          <View style={[styles.lockedIcon, { backgroundColor: colors.surfaceSubtle }]}>
            <Icon name="lock" size={22} color={colors.text} strokeWidth={1.9} />
          </View>
          <Muted style={{ textAlign: 'center' }}>
            {isBlocked ? t('profileBlockedBody') : t('privateProfileBody')}
          </Muted>
        </Card>
      ) : userPosts.length === 0 ? (
        <EmptyState
          icon="edit"
          message={t('noUserPosts')}
          actionLabel={t('back')}
          onAction={goBack}
        />
      ) : (
        <InteractivePostList
          items={userPosts}
          postsById={postsById}
          likedPostIds={likedPostIds}
          repostedPostIds={repostedPostIds}
          savedPostIds={savedPostIds}
          likedCommentIds={likedCommentIds}
          userPollVotes={userPollVotes}
          getCommentsForPost={getCommentsForPost}
          ownerProfile={ownerProfile}
          session={session}
          isGuest={isGuest}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  lockedCard: { alignItems: 'center', gap: 10, paddingVertical: 28 },
  lockedIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});

import { useEffect, useMemo, useState } from 'react';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../components/AppText';
import { AvatarLightboxModal } from '../components/AvatarModals';
import { BadgesGrid, type BadgeItem } from '../components/BadgesGrid';
import { withCountryCounts } from '../components/CountryBadges';
import { FollowListModal } from '../components/FollowListModal';
import { FollowButton } from '../components/FollowButton';
import { Icon } from '../components/Icon';
import { ProfilePostsSection } from '../components/ProfilePostsSection';
import { ProfileActionsMenu } from '../components/ProfileActionsMenu';
import { ProfileShareModal } from '../components/ProfileShareModal';
import { Card, CountryFlag, EmptyState, H2, LoadingScreen, Muted, RatesCredit, Screen } from '../components/ui';
import { BADGE_DEFS, TRAVELER_INTERESTS, type PublicTravelerProfile } from '../data/badges';
import { findCountry } from '../data/countries';
import { pick, useT } from '../i18n';
import {
  fetchPublicProfileByUsername,
  useOwnerBadges,
  useOwnerPublicProfile,
} from '../lib/publicProfileSync';
import { useSession } from '../lib/session';
import { useAppStore } from '../state/useAppStore';
import { BANNER_HEX, useTheme } from '../theme';

export default function PublicProfileScreen() {
  const { username: rawParam } = useLocalSearchParams<{ username?: string }>();
  const { t, lang } = useT();
  const { colors, palette, isDark } = useTheme();
  const { session } = useSession();
  const ownerProfile = useOwnerPublicProfile(session);
  const ownerBadges = useOwnerBadges();
  const followingUsernames = useAppStore((s) => s.followingUsernames);
  const blockedUsernames = useAppStore((s) => s.blockedUsernames);

  const targetUsername = (rawParam ?? ownerProfile.username).trim().replace(/^@+/, '').toLowerCase();
  const [loaded, setLoaded] = useState<{ key: string; profile: PublicTravelerProfile | null } | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [avatarPreviewOpen, setAvatarPreviewOpen] = useState(false);
  const [followModal, setFollowModal] = useState<'followers' | 'following' | null>(null);
  const isOwner = targetUsername === ownerProfile.username;

  useEffect(() => {
    if (isOwner) return;
    let cancelled = false;
    fetchPublicProfileByUsername(targetUsername, ownerProfile).then((p) => {
      if (!cancelled) setLoaded({ key: targetUsername, profile: p });
    });
    return () => {
      cancelled = true;
    };
  }, [isOwner, targetUsername, ownerProfile]);

  const loading = !isOwner && loaded?.key !== targetUsername;
  const profile = isOwner ? ownerProfile : (loaded?.key === targetUsername ? loaded.profile : null);

  const badgeItems = useMemo<BadgeItem[]>(() => {
    if (!profile) return [];
    if (profile.isOwner) return ownerBadges;
    const unlockedSet = new Set(profile.unlockedBadges);
    return BADGE_DEFS.map((badge) => {
      const unlocked = unlockedSet.has(badge.id);
      return {
        badge,
        progress: { current: unlocked ? 1 : 0, target: 1, unlocked },
      };
    });
  }, [profile, ownerBadges]);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/profile');
  };

  if (loading) {
    return <LoadingScreen />;
  }

  if (!profile) {
    return (
      <Screen>
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('back')}
            onPress={goBack}
            style={({ pressed }) => [styles.backBtn, { backgroundColor: colors.surfaceSubtle }, pressed && { opacity: 0.72 }]}
          >
            <Icon name="chevronLeft" size={20} color={colors.text} />
          </Pressable>
          <H2>{t('publicProfileTitle')}</H2>
        </View>
        <EmptyState
          icon="user"
          message={t('publicProfileMissing')}
          actionLabel={t('back')}
          onAction={goBack}
        />
      </Screen>
    );
  }

  const isFollowing = followingUsernames.includes(profile.username);
  const isBlocked = blockedUsernames.includes(profile.username);
  const effectiveFollowers = profile.isOwner
    ? profile.followersCount
    : profile.followersCount + (isFollowing ? 1 : 0);
  // Private accounts show their lists, stamps and badges to followers only (as on TikTok).
  const locked = !profile.isOwner && profile.isPrivate === true && !isFollowing;
  const earnedCount = badgeItems.filter((b) => b.progress.unlocked).length;
  const badgeCount = withCountryCounts(profile.unlockedBadges, earnedCount, badgeItems.length);
  const bannerPair = BANNER_HEX[profile.bannerColor] ?? BANNER_HEX.ocean;
  const bannerHex = isDark ? bannerPair.dark : bannerPair.light;
  const initials =
    profile.fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'U';

  return (
    <Screen>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('back')}
          onPress={goBack}
          style={({ pressed }) => [styles.backBtn, { backgroundColor: colors.surfaceSubtle }, pressed && { opacity: 0.72 }]}
        >
          <Icon name="chevronLeft" size={20} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <H2>@{profile.username}</H2>
          <Muted>{t('publicProfileTitle')}</Muted>
        </View>
        {!profile.isOwner && <ProfileActionsMenu target={profile} />}
      </View>

      <Card style={styles.heroCard}>
        <View style={[styles.banner, { backgroundColor: bannerHex }]}>
          <View style={styles.orb1} pointerEvents="none" />
          <View style={styles.orb2} pointerEvents="none" />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('shareProfile')}
            onPress={() => setShareOpen(true)}
            style={({ pressed }) => [styles.bannerIconBtn, pressed && { opacity: 0.82 }]}
          >
            <Icon name="share" size={16} color="#FFFFFF" strokeWidth={2.1} />
          </Pressable>
        </View>

        <View style={styles.heroBody}>
          <View style={styles.avatarRow}>
            <Pressable
              accessibilityRole={profile.avatarUrl ? 'button' : undefined}
              accessibilityLabel={profile.fullName}
              disabled={!profile.avatarUrl}
              onPress={() => setAvatarPreviewOpen(true)}
              style={({ pressed }) => [
                styles.avatar,
                { backgroundColor: colors.surfaceSubtle, borderColor: colors.surface },
                pressed && profile.avatarUrl && { opacity: 0.88 },
              ]}
            >
              {profile.avatarUrl ? (
                <Image source={{ uri: profile.avatarUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
              ) : (
                <Text style={[styles.avatarText, { color: colors.text }]}>{initials}</Text>
              )}
            </Pressable>
          </View>

          <View style={styles.nameRow}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[styles.name, { color: colors.text }]}>{profile.fullName}</Text>
              <Text style={[styles.handle, { color: palette.tealStrong }]}>@{profile.username}</Text>
            </View>
            {!profile.isOwner ? (
              <View style={styles.publicActionsRow}>
                {!isBlocked && <FollowButton target={profile} />}
                {!isBlocked && <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('sendMessageBtn')}
                  onPress={() => router.push(`/dm?username=${encodeURIComponent(profile.username)}`)}
                  style={({ pressed }) => [
                    styles.iconPillBtn,
                    { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Icon name="chat" size={16} color={colors.text} strokeWidth={2} />
                </Pressable>}
              </View>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('editPublicProfile')}
                onPress={() => router.replace('/profile')}
                style={({ pressed }) => [
                  styles.iconPillBtn,
                  { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Icon name="edit" size={16} color={colors.text} strokeWidth={2} />
              </Pressable>
            )}
          </View>

          {!!profile.bio && (
            <Text style={[styles.bio, { color: colors.text }]}>{profile.bio}</Text>
          )}

          {profile.interests.length > 0 && (
            <View style={styles.interestsWrap}>
              {profile.interests.map((id) => {
                const preset = TRAVELER_INTERESTS.find((p) => p.id === id);
                const label = preset ? pick(preset.label, lang) : id;
                return (
                  <View key={id} style={[styles.interestPill, { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle }]}>
                    <Text style={[styles.interestText, { color: colors.text }]}>{label}</Text>
                  </View>
                );
              })}
            </View>
          )}

          <View style={[styles.statsRow, { borderTopColor: colors.borderSubtle }]}>
            <Pressable
              accessibilityRole="button"
              onPress={() => { if (!locked) setFollowModal('followers'); }}
              style={({ pressed }) => [styles.statCell, pressed && { opacity: 0.72 }]}
            >
              <Text style={[styles.statVal, { color: colors.text }]}>{effectiveFollowers}</Text>
              <Muted>{t('followersLabel')}</Muted>
            </Pressable>
            <View style={[styles.statDivider, { backgroundColor: colors.borderSubtle }]} />
            <Pressable
              accessibilityRole="button"
              onPress={() => { if (!locked) setFollowModal('following'); }}
              style={({ pressed }) => [styles.statCell, pressed && { opacity: 0.72 }]}
            >
              <Text style={[styles.statVal, { color: colors.text }]}>{profile.followingCount}</Text>
              <Muted>{t('followingLabel')}</Muted>
            </Pressable>
            <View style={[styles.statDivider, { backgroundColor: colors.borderSubtle }]} />
            <Pressable
              accessibilityRole="button"
              onPress={() => { if (!locked) router.push(`/badges?username=${encodeURIComponent(profile.username)}`); }}
              style={({ pressed }) => [styles.statCell, pressed && { opacity: 0.72 }]}
            >
              <Text style={[styles.statVal, { color: palette.royalBlue }]}>{earnedCount}</Text>
              <Muted>{t('badgesTitle').split(' ')[0]}</Muted>
            </Pressable>
          </View>
        </View>
      </Card>

      {locked || isBlocked ? (
        <Card style={styles.lockedCard}>
          <View style={[styles.lockedIcon, { backgroundColor: colors.surfaceSubtle }]}>
            <Icon name="lock" size={22} color={colors.text} strokeWidth={1.9} />
          </View>
          <Text style={[styles.secTitle, { color: colors.text }]}>
            {isBlocked ? t('profileBlockedTitle') : t('privateProfileTitle')}
          </Text>
          <Muted style={{ textAlign: 'center' }}>
            {isBlocked ? t('profileBlockedBody') : t('privateProfileBody')}
          </Muted>
        </Card>
      ) : (
        <>
      <ProfilePostsSection username={profile.username} displayName={profile.fullName} />

      <Card style={{ gap: 12 }}>
        <View style={styles.cardHeader}>
          <Text style={[styles.secTitle, { color: colors.text }]}>{t('travelHistoryTitle')}</Text>
          {profile.showTravelHistory && (
            <Muted>{profile.travelHistory.length}</Muted>
          )}
        </View>
        {!profile.showTravelHistory ? (
          <View style={[styles.hiddenBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle }]}>
            <Icon name="shield" size={16} color={colors.textMuted} strokeWidth={1.8} />
            <Text style={[styles.hiddenText, { color: colors.textMuted }]}>{t('travelHistoryHidden')}</Text>
          </View>
        ) : profile.travelHistory.length === 0 ? (
          <Muted>{t('travelHistoryEmpty')}</Muted>
        ) : (
          <View style={styles.stampsWrap}>
            {profile.travelHistory.map((stamp) => {
              const c = findCountry(stamp.iso2);
              return (
                <View key={stamp.iso2} style={[styles.stampPill, { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle }]}>
                  <CountryFlag code={c.code} size="sm" />
                  <Text style={[styles.stampCountry, { color: colors.text }]}>{pick(c.name, lang)}</Text>
                  <Text style={[styles.stampYear, { color: colors.textMuted }]}>{stamp.year}</Text>
                </View>
              );
            })}
          </View>
        )}
      </Card>

      <Card style={{ gap: 12 }}>
        <View style={styles.cardHeader}>
          <Text style={[styles.secTitle, { color: colors.text }]}>{t('badgesTitle')}</Text>
          <Muted>{badgeCount.n} / {badgeCount.total}</Muted>
        </View>
        <BadgesGrid items={badgeItems} limit={8} columns={4} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('viewMoreBadges')}
          onPress={() => router.push(`/badges?username=${encodeURIComponent(profile.username)}`)}
          style={({ pressed }) => [
            styles.badgesMoreBtn,
            { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
            pressed && { opacity: 0.78 },
          ]}
        >
          <Text style={[styles.badgesMoreBtnText, { color: colors.link }]}>{t('seeMorePosts')}</Text>
          <Icon name="arrowRight" size={16} color={colors.link} strokeWidth={2.2} />
        </Pressable>
      </Card>
        </>
      )}

      <RatesCredit />
      <ProfileShareModal
        visible={shareOpen}
        username={profile.username}
        fullName={profile.fullName}
        onClose={() => setShareOpen(false)}
      />
      <FollowListModal
        visible={Boolean(followModal)}
        kind={followModal ?? 'followers'}
        target={profile}
        onClose={() => setFollowModal(null)}
      />
      <AvatarLightboxModal
        visible={avatarPreviewOpen}
        uri={profile.avatarUrl}
        name={profile.fullName}
        onClose={() => setAvatarPreviewOpen(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  heroCard: { padding: 0, overflow: 'hidden', gap: 0 },
  banner: { height: 96, padding: 12, alignItems: 'flex-end', justifyContent: 'flex-start', position: 'relative', overflow: 'hidden' },
  bannerIconBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(23, 22, 27, 0.42)', alignItems: 'center', justifyContent: 'center' },
  orb1: { position: 'absolute', right: -24, bottom: -36, width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(255,255,255,0.12)' },
  orb2: { position: 'absolute', left: -20, top: -28, width: 88, height: 88, borderRadius: 44, backgroundColor: 'rgba(255,255,255,0.08)' },
  heroBody: { paddingHorizontal: 16, paddingBottom: 16, gap: 10 },
  avatarRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'flex-start', marginTop: -34 },
  nameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 2 },
  avatar: { width: 68, height: 68, borderRadius: 16, borderWidth: 3, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatarText: { fontSize: 22, fontWeight: '800', letterSpacing: 0.3 },
  lockedCard: { alignItems: 'center', gap: 8, paddingVertical: 26 },
  lockedIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  publicActionsRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconPillBtn: { width: 38, height: 38, borderRadius: 19, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 19, fontWeight: '700', letterSpacing: -0.2 },
  handle: { fontSize: 13.5, fontWeight: '700' },
  bio: { fontSize: 13.5, lineHeight: 19 },
  interestsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  interestPill: { paddingHorizontal: 11, paddingVertical: 5, borderRadius: 999, borderWidth: StyleSheet.hairlineWidth },
  interestText: { fontSize: 12, fontWeight: '600' },
  statsRow: { flexDirection: 'row', alignItems: 'center', paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, marginTop: 2 },
  statCell: { flex: 1, alignItems: 'center', gap: 2 },
  statVal: { fontSize: 17, fontWeight: '800' },
  statDivider: { width: 1, height: 26 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  secTitle: { fontSize: 16, fontWeight: '700' },
  badgesMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  badgesMoreBtnText: { fontSize: 14, fontWeight: '700' },
  hiddenBox: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth },
  hiddenText: { flex: 1, fontSize: 13, lineHeight: 18 },
  stampsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stampPill: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 11, paddingVertical: 7, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth },
  stampCountry: { fontSize: 13, fontWeight: '600' },
  stampYear: { fontSize: 11.5, fontWeight: '600' },
});

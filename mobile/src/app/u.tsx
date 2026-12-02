import { useEffect, useMemo, useState } from 'react';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../components/AppText';
import { BadgesGrid, type BadgeItem } from '../components/BadgesGrid';
import { Icon } from '../components/Icon';
import { ProfileShareModal } from '../components/ProfileShareModal';
import { Card, CountryFlag, EmptyState, H2, LoadingScreen, Muted, RatesCredit, Screen } from '../components/ui';
import { BADGE_DEFS, TRAVELER_INTERESTS, type PublicTravelerProfile } from '../data/badges';
import { findCountry } from '../data/countries';
import { pick, useT } from '../i18n';
import {
  fetchPublicProfileByUsername,
  toggleFollowTraveler,
  useOwnerBadges,
  useOwnerPublicProfile,
} from '../lib/publicProfileSync';
import { useSession } from '../lib/session';
import { useAppStore, type BannerColor } from '../state/useAppStore';
import { useTheme } from '../theme';

const BANNER_HEX: Record<BannerColor, { light: string; dark: string }> = {
  ocean: { light: '#3760F9', dark: '#3760F9' },
  slate: { light: '#17161B', dark: '#0D0D14' },
  indigo: { light: '#5A56D6', dark: '#2E2B7A' },
  sage: { light: '#2D6A5E', dark: '#173E37' },
  terracotta: { light: '#9E4B3B', dark: '#54241C' },
  charcoal: { light: '#262834', dark: '#13131B' },
};

export default function PublicProfileScreen() {
  const { username: rawParam } = useLocalSearchParams<{ username?: string }>();
  const { t, tf, lang } = useT();
  const { colors, palette, shadow, isDark } = useTheme();
  const { session } = useSession();
  const ownerProfile = useOwnerPublicProfile(session);
  const ownerBadges = useOwnerBadges();
  const followingUsernames = useAppStore((s) => s.followingUsernames);

  const targetUsername = (rawParam ?? ownerProfile.username).trim().replace(/^@+/, '').toLowerCase();
  const [loaded, setLoaded] = useState<{ key: string; profile: PublicTravelerProfile | null } | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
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
  const effectiveFollowers = profile.isOwner
    ? profile.followersCount
    : profile.followersCount + (isFollowing ? 1 : 0);
  const earnedCount = badgeItems.filter((b) => b.progress.unlocked).length;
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
      </View>

      <Card style={styles.heroCard}>
        <View style={[styles.banner, { backgroundColor: bannerHex }]}>
          <View style={styles.orb1} pointerEvents="none" />
          <View style={styles.orb2} pointerEvents="none" />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('shareProfile')}
            onPress={() => setShareOpen(true)}
            style={({ pressed }) => [styles.bannerShareBtn, pressed && { opacity: 0.82 }]}
          >
            <Icon name="share" size={14} color="#FFFFFF" strokeWidth={2.1} />
            <Text style={styles.bannerShareText}>{t('shareProfile')}</Text>
          </Pressable>
        </View>

        <View style={styles.heroBody}>
          <View style={styles.avatarRow}>
            <View style={[styles.avatar, shadow.card, { backgroundColor: colors.surfaceSubtle, borderColor: colors.surface }]}>
              {profile.avatarUrl ? (
                <Image source={{ uri: profile.avatarUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
              ) : (
                <Text style={[styles.avatarText, { color: colors.text }]}>{initials}</Text>
              )}
            </View>
          </View>

          <View style={styles.nameRow}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[styles.name, { color: colors.text }]}>{profile.fullName}</Text>
              <Text style={[styles.handle, { color: palette.tealStrong }]}>@{profile.username}</Text>
            </View>
            {!profile.isOwner ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => void toggleFollowTraveler(profile, session)}
                style={({ pressed }) => [
                  styles.followBtn,
                  {
                    backgroundColor: isFollowing ? colors.surfaceSubtle : palette.royalBlue,
                    borderWidth: isFollowing ? 1 : 0,
                    borderColor: colors.border,
                  },
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Icon
                  name={isFollowing ? 'check' : 'user'}
                  size={15}
                  color={isFollowing ? colors.text : '#FFFFFF'}
                  strokeWidth={2}
                />
                <Text style={[styles.followText, { color: isFollowing ? colors.text : '#FFFFFF' }]}>
                  {isFollowing ? t('followingBtn') : t('followBtn')}
                </Text>
              </Pressable>
            ) : (
              <Pressable
                accessibilityRole="button"
                onPress={() => router.replace('/profile')}
                style={({ pressed }) => [
                  styles.editChip,
                  { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Text style={[styles.editChipText, { color: colors.link }]}>{t('editPublicProfile')}</Text>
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
            <View style={styles.statCell}>
              <Text style={[styles.statVal, { color: colors.text }]}>{effectiveFollowers}</Text>
              <Muted>{t('followersLabel')}</Muted>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.borderSubtle }]} />
            <View style={styles.statCell}>
              <Text style={[styles.statVal, { color: colors.text }]}>{profile.followingCount}</Text>
              <Muted>{t('followingLabel')}</Muted>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.borderSubtle }]} />
            <View style={styles.statCell}>
              <Text style={[styles.statVal, { color: palette.royalBlue }]}>{earnedCount}</Text>
              <Muted>{t('badgesTitle').split(' ')[0]}</Muted>
            </View>
          </View>
        </View>
      </Card>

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
          <Muted>{tf('badgesEarnedCount', { n: earnedCount, total: badgeItems.length })}</Muted>
        </View>
        <BadgesGrid items={badgeItems} />
      </Card>

      <RatesCredit />
      <ProfileShareModal
        visible={shareOpen}
        username={profile.username}
        fullName={profile.fullName}
        onClose={() => setShareOpen(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  heroCard: { padding: 0, overflow: 'hidden', gap: 0 },
  banner: { height: 82, padding: 12, alignItems: 'flex-end', justifyContent: 'flex-start', position: 'relative', overflow: 'hidden' },
  bannerShareBtn: { height: 30, paddingHorizontal: 11, borderRadius: 15, backgroundColor: 'rgba(23, 22, 27, 0.42)', flexDirection: 'row', alignItems: 'center', gap: 6 },
  bannerShareText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  orb1: { position: 'absolute', right: -20, top: -30, width: 110, height: 110, borderRadius: 55, backgroundColor: 'rgba(255,255,255,0.12)' },
  orb2: { position: 'absolute', left: 30, bottom: -40, width: 85, height: 85, borderRadius: 43, backgroundColor: 'rgba(210,252,89,0.18)' },
  heroBody: { paddingHorizontal: 18, paddingBottom: 18, marginTop: -30, gap: 10 },
  avatarRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'flex-start' },
  nameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 4 },
  avatar: { width: 68, height: 68, borderRadius: 34, borderWidth: 3, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatarText: { fontSize: 22, fontWeight: '800' },
  followBtn: { height: 38, paddingHorizontal: 16, borderRadius: 19, flexDirection: 'row', alignItems: 'center', gap: 7 },
  followText: { fontSize: 13.5, fontWeight: '700' },
  editChip: { height: 34, paddingHorizontal: 14, borderRadius: 17, borderWidth: StyleSheet.hairlineWidth, justifyContent: 'center' },
  editChipText: { fontSize: 12.5, fontWeight: '700' },
  name: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  handle: { fontSize: 13.5, fontWeight: '700' },
  bio: { fontSize: 14, lineHeight: 20 },
  interestsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  interestPill: { paddingHorizontal: 11, paddingVertical: 5, borderRadius: 999, borderWidth: StyleSheet.hairlineWidth },
  interestText: { fontSize: 12, fontWeight: '600' },
  statsRow: { flexDirection: 'row', alignItems: 'center', paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, marginTop: 4 },
  statCell: { flex: 1, alignItems: 'center', gap: 2 },
  statVal: { fontSize: 17, fontWeight: '800' },
  statDivider: { width: 1, height: 26 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  secTitle: { fontSize: 16, fontWeight: '700' },
  hiddenBox: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth },
  hiddenText: { flex: 1, fontSize: 13, lineHeight: 18 },
  stampsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stampPill: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 11, paddingVertical: 7, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth },
  stampCountry: { fontSize: 13, fontWeight: '600' },
  stampYear: { fontSize: 11.5, fontWeight: '600' },
});

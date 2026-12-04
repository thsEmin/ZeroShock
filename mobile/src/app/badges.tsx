import { useEffect, useMemo, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../components/AppText';
import { BadgesGrid, type BadgeItem } from '../components/BadgesGrid';
import { CountryBadgesCard, withCountryCounts } from '../components/CountryBadges';
import { Icon } from '../components/Icon';
import { Card, Chip, EmptyState, H2, LoadingScreen, Muted, Screen } from '../components/ui';
import { BADGE_CATEGORIES, BADGE_DEFS, type BadgeCategory, type PublicTravelerProfile } from '../data/badges';
import { pick, useT } from '../i18n';
import { fetchPublicProfileByUsername, useOwnerBadges, useOwnerPublicProfile } from '../lib/publicProfileSync';
import { useSession } from '../lib/session';
import { useTheme } from '../theme';

export default function AllBadgesScreen() {
  const { username: rawParam } = useLocalSearchParams<{ username?: string }>();
  const { t, tf, lang } = useT();
  const { colors } = useTheme();
  const { session } = useSession();
  const ownerProfile = useOwnerPublicProfile(session);
  const ownerBadges = useOwnerBadges();
  const [catFilter, setCatFilter] = useState<'all' | BadgeCategory>('all');

  const targetUsername = (rawParam ?? ownerProfile.username).trim().replace(/^@+/, '').toLowerCase();
  const isOwner = targetUsername === ownerProfile.username;
  const [loaded, setLoaded] = useState<{ key: string; profile: PublicTravelerProfile | null } | null>(null);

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

  const items = useMemo<BadgeItem[]>(() => {
    if (isOwner) return ownerBadges;
    if (!profile) return [];
    const unlockedSet = new Set(profile.unlockedBadges);
    return BADGE_DEFS.map((badge) => {
      const unlocked = unlockedSet.has(badge.id);
      return {
        badge,
        progress: { current: unlocked ? 1 : 0, target: 1, unlocked },
      };
    });
  }, [isOwner, profile, ownerBadges]);

  if (loading) return <LoadingScreen />;

  const earnedCount = items.filter((b) => b.progress.unlocked).length;
  const shownCategories = catFilter === 'all'
    ? BADGE_CATEGORIES
    : BADGE_CATEGORIES.filter((c) => c.id === catFilter);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace(isOwner ? '/profile' : `/u?username=${encodeURIComponent(targetUsername)}`);
  };

  // Unknown username: say so instead of showing the viewer's own badges under that name.
  if (!isOwner && !profile) {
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
          <H2>{t('badgesTitle')}</H2>
        </View>
        <EmptyState icon="user" message={t('publicProfileMissing')} actionLabel={t('back')} onAction={goBack} />
      </Screen>
    );
  }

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
          <H2>{t('badgesTitle')}</H2>
          <Muted>
            @{profile?.username ?? targetUsername} · {tf('badgesEarnedCount', withCountryCounts(profile?.unlockedBadges ?? [], earnedCount, items.length))}
          </Muted>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
        <Chip label={t('allBadgesTab')} on={catFilter === 'all'} onPress={() => setCatFilter('all')} />
        {BADGE_CATEGORIES.map((c) => (
          <Chip
            key={c.id}
            label={pick(c.label, lang)}
            on={catFilter === c.id}
            onPress={() => setCatFilter(c.id)}
          />
        ))}
      </ScrollView>

      {catFilter === 'all' && <CountryBadgesCard ids={profile?.unlockedBadges ?? []} owner={isOwner} />}

      {shownCategories.map((cat) => {
        const catItems = items.filter((item) => item.badge.category === cat.id);
        const catEarned = catItems.filter((item) => item.progress.unlocked).length;
        return (
          <Card key={cat.id} style={{ gap: 14 }}>
            <View style={styles.catHeader}>
              <Text style={[styles.catTitle, { color: colors.text }]}>{pick(cat.label, lang)}</Text>
              <Muted>{catEarned} / {catItems.length}</Muted>
            </View>
            <BadgesGrid items={catItems} />
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  chipsRow: { flexDirection: 'row', gap: 8, paddingVertical: 2 },
  catHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  catTitle: { fontSize: 16, fontWeight: '700' },
});

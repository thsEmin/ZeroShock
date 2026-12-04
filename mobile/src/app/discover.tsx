import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Text, TextInput } from '../components/AppText';
import { Icon } from '../components/Icon';
import { Card, H2, LoadingBlock, Muted, Screen } from '../components/ui';
import type { PublicTravelerProfile } from '../data/badges';
import { useT } from '../i18n';
import {
  searchCommunityTravelers,
  toggleFollowTraveler,
  useOwnerPublicProfile,
} from '../lib/publicProfileSync';
import { useSession } from '../lib/session';
import { useAppStore } from '../state/useAppStore';
import { useTheme } from '../theme';

/** Standalone traveler discovery page opened from the Profile top-right `user+` action. */
export default function DiscoverTravelersScreen() {
  const { t } = useT();
  const { colors, palette } = useTheme();
  const { session } = useSession();
  const ownerProfile = useOwnerPublicProfile(session);
  const followingUsernames = useAppStore((s) => s.followingUsernames);

  const [query, setQuery] = useState('');
  const [travelers, setTravelers] = useState<PublicTravelerProfile[]>([]);
  const [limit, setLimit] = useState(20);
  // Which search the shown list answers; while it differs from the current one, a search is running.
  const searchKey = `${ownerProfile.username}|${query}`;
  const [answeredKey, setAnsweredKey] = useState<string | null>(null);
  const searching = answeredKey !== searchKey;

  useEffect(() => {
    let cancelled = false;
    searchCommunityTravelers(query, ownerProfile.username)
      .then((list) => {
        if (!cancelled) setTravelers(list);
      })
      .finally(() => {
        if (!cancelled) setAnsweredKey(`${ownerProfile.username}|${query}`);
      });
    return () => {
      cancelled = true;
    };
  }, [query, ownerProfile.username]);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/profile');
  };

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
          <H2>{t('communityTitle')}</H2>
        </View>
        <View style={[styles.countPill, { backgroundColor: colors.surfaceSubtle }]}>
          <Text style={[styles.countText, { color: colors.textMuted }]}>{travelers.length}</Text>
        </View>
      </View>

      <Card style={{ gap: 12 }}>
        <View style={[styles.searchBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle }]}>
          <Icon name="search" size={16} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={(val) => {
              setQuery(val);
              setLimit(20);
            }}
            placeholder={t('searchTravelersPh')}
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.text }]}
            autoCapitalize="none"
          />
          {!!query && (
            <Pressable onPress={() => { setQuery(''); setLimit(20); }} hitSlop={6}>
              <Icon name="close" size={14} color={colors.textMuted} />
            </Pressable>
          )}
        </View>

        {/* Until the first answer arrives, a spinner rather than "no travelers found". */}
        {searching && travelers.length === 0 ? (
          <LoadingBlock />
        ) : travelers.length === 0 ? (
          <View style={{ paddingVertical: 24, alignItems: 'center' }}>
            <Muted>{t('noTravelersFound')}</Muted>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {travelers.slice(0, limit).map((tr, idx) => {
              const isFollowing = followingUsernames.includes(tr.username);
              const initials =
                tr.fullName
                  .split(/\s+/)
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((p) => p[0]?.toUpperCase() ?? '')
                  .join('') || 'U';
              return (
                <View
                  key={tr.username}
                  style={[
                    styles.travelerRow,
                    idx === 0 && { borderTopWidth: 0, paddingTop: 2 },
                    { borderTopColor: colors.borderSubtle },
                  ]}
                >
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push(`/u?username=${encodeURIComponent(tr.username)}`)}
                    style={({ pressed }) => [styles.travelerMain, pressed && { opacity: 0.78 }]}
                  >
                    <View style={[styles.travelerAvatar, { backgroundColor: colors.surfaceSubtle }]}>
                      <Text style={[styles.travelerInitials, { color: colors.text }]}>{initials}</Text>
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[styles.travelerName, { color: colors.text }]} numberOfLines={1}>
                        {tr.fullName}
                      </Text>
                      <Text style={[styles.travelerHandle, { color: palette.tealStrong }]} numberOfLines={1}>
                        @{tr.username}
                      </Text>
                      {!!tr.bio && (
                        <Text style={{ fontSize: 12, color: colors.textMuted }} numberOfLines={1}>
                          {tr.bio}
                        </Text>
                      )}
                    </View>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void toggleFollowTraveler(tr, session)}
                    style={({ pressed }) => [
                      styles.followBtn,
                      {
                        backgroundColor: isFollowing ? colors.surfaceSubtle : palette.royalBlue,
                        borderWidth: isFollowing ? 1 : 0,
                        borderColor: colors.border,
                      },
                      pressed && { opacity: 0.82 },
                    ]}
                  >
                    <Text style={[styles.followBtnText, { color: isFollowing ? colors.text : '#FFFFFF' }]}>
                      {isFollowing ? t('followingBtn') : t('followBtn')}
                    </Text>
                  </Pressable>
                </View>
              );
            })}

            {travelers.length > limit && (
              <Pressable
                accessibilityRole="button"
                onPress={() => setLimit((n) => n + 20)}
                style={({ pressed }) => [
                  styles.moreBtn,
                  { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Text style={[styles.moreBtnText, { color: colors.text }]}>
                  {t('viewMoreBadges')} ({travelers.length - limit})
                </Text>
              </Pressable>
            )}
          </View>
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  countPill: { paddingHorizontal: 11, paddingVertical: 5, borderRadius: 999 },
  countText: { fontSize: 12.5, fontWeight: '700' },
  searchBox: { height: 42, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchInput: { flex: 1, fontSize: 14, height: '100%' },
  travelerRow: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  travelerMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 11 },
  travelerAvatar: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  travelerInitials: { fontSize: 14, fontWeight: '800' },
  travelerName: { fontSize: 14, fontWeight: '700' },
  travelerHandle: { fontSize: 12, fontWeight: '700' },
  followBtn: { height: 34, paddingHorizontal: 12, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  followBtnText: { fontSize: 12, fontWeight: '700' },
  moreBtn: { height: 40, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  moreBtnText: { fontSize: 13, fontWeight: '700' },
});

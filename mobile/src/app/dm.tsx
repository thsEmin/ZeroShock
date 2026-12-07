import { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, TextInput } from '../components/AppText';
import { openGuestPrompt } from '../components/GuestAuth';
import { Icon } from '../components/Icon';
import { ReportSheet } from '../components/ReportSheet';
import { LoadingScreen, Muted } from '../components/ui';
import { TRAVELER_INTERESTS, type PublicTravelerProfile } from '../data/badges';
import { pick, useT } from '../i18n';
import {
  formatRelativeTime,
  markDmThreadRead,
  sendDirectMessage,
  useCommunityFeed,
  useDirectMessages,
} from '../lib/communitySync';
import {
  fetchPublicProfileByUsername,
  normalizeUsername,
  useOwnerPublicProfile,
} from '../lib/publicProfileSync';
import { useSession } from '../lib/session';
import { isReportable } from '../lib/moderation';
import { useAppStore } from '../state/useAppStore';
import { useTheme } from '../theme';

/** Direct 1-on-1 chat screen supporting text messages and shared Community post previews. */
export default function DirectMessageScreen() {
  const { username: rawParam } = useLocalSearchParams<{ username?: string }>();
  const { t, lang } = useT();
  const { colors, palette } = useTheme();
  const insets = useSafeAreaInsets();
  const { session } = useSession();
  const isGuest = useAppStore((s) => s.guest && !session);
  const followingUsernames = useAppStore((s) => s.followingUsernames);
  const blockedUsernames = useAppStore((s) => s.blockedUsernames);
  const ownerProfile = useOwnerPublicProfile(session);
  const { messages } = useDirectMessages(session);
  const { posts } = useCommunityFeed(session);
  const [reporting, setReporting] = useState<{ type: 'dm'; id: string } | null>(null);

  const targetUsername = normalizeUsername(rawParam ?? '');
  const [loaded, setLoaded] = useState<{ key: string; profile: PublicTravelerProfile | null } | null>(null);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!targetUsername) return;
    let cancelled = false;
    fetchPublicProfileByUsername(targetUsername, ownerProfile).then((p) => {
      if (!cancelled) setLoaded({ key: targetUsername, profile: p });
    });
    return () => {
      cancelled = true;
    };
  }, [targetUsername, ownerProfile]);

  useEffect(() => {
    if (targetUsername) void markDmThreadRead(targetUsername, session);
  }, [targetUsername, session, messages.length]);

  const partner = loaded?.key === targetUsername ? loaded.profile : null;
  const isBlocked = blockedUsernames.includes(targetUsername);
  const loading = Boolean(targetUsername) && loaded?.key !== targetUsername;

  const thread = useMemo(() => {
    const me = normalizeUsername(ownerProfile.username);
    return messages.filter((m) => {
      const s = normalizeUsername(m.senderUsername);
      const r = normalizeUsername(m.recipientUsername);
      return (s === me && r === targetUsername) || (s === targetUsername && r === me);
    });
  }, [messages, ownerProfile.username, targetUsername]);

  const postsById = useMemo(() => new Map(posts.map((p) => [p.id, p])), [posts]);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/messages');
  };

  if (loading) return <LoadingScreen />;

  const recipientTarget: PublicTravelerProfile = partner ?? {
    username: targetUsername,
    fullName: targetUsername || 'Səyyah',
    bio: '',
    interests: [],
    bannerColor: 'ocean',
    showTravelHistory: true,
    travelHistory: [],
    unlockedBadges: [],
    followersCount: 0,
    followingCount: 0,
  };

  const initials =
    recipientTarget.fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || 'U';
  const effectiveFollowers =
    recipientTarget.followersCount + (followingUsernames.includes(recipientTarget.username) ? 1 : 0);

  const handleSend = async () => {
    if (!draft.trim() || busy) return;
    if (isGuest) {
      openGuestPrompt('save');
      return;
    }
    setBusy(true);
    try {
      await sendDirectMessage({ recipient: recipientTarget, content: draft.trim() }, ownerProfile, session);
      setDraft('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.root, { backgroundColor: colors.background }]}
    >
      {isBlocked ? (
        <View style={[styles.composerBar, { justifyContent: 'center', paddingBottom: Math.max(insets.bottom + 8, 12), backgroundColor: colors.surface, borderTopColor: colors.borderSubtle }]}>
          <Muted>{t('profileBlockedBody')}</Muted>
        </View>
      ) : <View
        style={[
          styles.header,
          {
            paddingTop: Math.max(insets.top + 10, 14),
            backgroundColor: colors.surface,
            borderBottomColor: colors.borderSubtle,
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('back')}
          onPress={goBack}
          style={({ pressed }) => [styles.backBtn, { backgroundColor: colors.surfaceSubtle }, pressed && { opacity: 0.72 }]}
        >
          <Icon name="chevronLeft" size={20} color={colors.text} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push(`/u?username=${encodeURIComponent(recipientTarget.username)}`)}
          style={({ pressed }) => [styles.partnerBtn, pressed && { opacity: 0.78 }]}
        >
          <View style={[styles.avatar, { backgroundColor: colors.surfaceSubtle }]}>
            {recipientTarget.avatarUrl ? (
              <Image source={{ uri: recipientTarget.avatarUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
            ) : (
              <Text style={[styles.initials, { color: colors.text }]}>{initials}</Text>
            )}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.partnerName, { color: colors.text }]} numberOfLines={1}>
              {recipientTarget.fullName}
            </Text>
            <Text style={[styles.partnerHandle, { color: palette.tealStrong }]} numberOfLines={1}>
              @{recipientTarget.username}
            </Text>
          </View>
        </Pressable>
      </View>}

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push(`/u?username=${encodeURIComponent(recipientTarget.username)}`)}
          style={({ pressed }) => [
            styles.dmProfileHero,
            { borderBottomColor: colors.borderSubtle },
            pressed && { opacity: 0.8 },
          ]}
        >
          <View style={[styles.heroAvatar, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
            {recipientTarget.avatarUrl ? (
              <Image source={{ uri: recipientTarget.avatarUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
            ) : (
              <Text style={[styles.heroInitials, { color: colors.text }]}>{initials}</Text>
            )}
          </View>
          <Text style={[styles.heroName, { color: colors.text }]} numberOfLines={1}>
            {recipientTarget.fullName}
          </Text>
          <Text style={[styles.heroHandle, { color: palette.tealStrong }]} numberOfLines={1}>
            @{recipientTarget.username}
          </Text>
          <Text style={[styles.heroStats, { color: colors.textMuted }]}>
            <Text style={{ fontWeight: '700', color: colors.text }}>{effectiveFollowers}</Text> {t('followersLabel')} ·{' '}
            <Text style={{ fontWeight: '700', color: colors.text }}>{recipientTarget.followingCount}</Text> {t('followingLabel')}
          </Text>
          {!!recipientTarget.bio && (
            <Text style={[styles.heroBio, { color: colors.textMuted }]} numberOfLines={2}>
              {recipientTarget.bio}
            </Text>
          )}
          {recipientTarget.interests.length > 0 && (
            <View style={styles.heroInterests}>
              {recipientTarget.interests.slice(0, 4).map((id) => {
                const preset = TRAVELER_INTERESTS.find((p) => p.id === id);
                const label = preset ? pick(preset.label, lang) : id;
                return (
                  <View
                    key={id}
                    style={[styles.heroChip, { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle }]}
                  >
                    <Text style={[styles.heroChipText, { color: colors.text }]}>{label}</Text>
                  </View>
                );
              })}
            </View>
          )}
        </Pressable>

        {thread.length === 0 ? (
          <View style={styles.emptyBox}>
            <Muted>{t('noMessagesYet')}</Muted>
          </View>
        ) : (
          thread.map((m) => {
            const mine = normalizeUsername(m.senderUsername) === normalizeUsername(ownerProfile.username);
            const shared = m.sharedPostId ? postsById.get(m.sharedPostId) : undefined;
            return (
              <View key={m.id} style={[styles.msgWrap, mine ? styles.msgRight : styles.msgLeft]}>
                <View
                  style={[
                    styles.bubble,
                    {
                      backgroundColor: mine ? palette.royalBlue : colors.surface,
                      borderWidth: mine ? 0 : StyleSheet.hairlineWidth,
                      borderColor: colors.borderSubtle,
                    },
                  ]}
                >
                  {shared && (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => router.push('/community')}
                      style={[
                        styles.sharedCard,
                        { backgroundColor: mine ? 'rgba(255,255,255,0.16)' : colors.surfaceSubtle },
                      ]}
                    >
                      <Text style={{ fontSize: 11.5, fontWeight: '700', color: mine ? '#E3E2FF' : palette.tealStrong }}>
                        {t('sharedPostPreview')} · @{shared.authorUsername}
                      </Text>
                      <Text style={{ fontSize: 12.5, color: mine ? '#FFFFFF' : colors.text }} numberOfLines={3}>
                        {shared.content}
                      </Text>
                    </Pressable>
                  )}
                  {!!m.content && (
                    <Text style={[styles.msgText, { color: mine ? '#FFFFFF' : colors.text }]}>
                      {m.content}
                    </Text>
                  )}
                  <View style={styles.msgMeta}>
                    <Text style={[styles.msgTime, { color: mine ? 'rgba(255,255,255,0.72)' : colors.textMuted }]}>
                      {formatRelativeTime(m.createdAt, lang)}
                    </Text>
                    {!mine && isReportable(m.id) && (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={t('reportMessage')}
                        onPress={() => setReporting({ type: 'dm', id: m.id })}
                        hitSlop={8}
                      >
                        <Icon name="warning" size={12} color={colors.textMuted} strokeWidth={1.9} />
                      </Pressable>
                    )}
                  </View>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      <View
        style={[
          styles.composerBar,
          {
            paddingBottom: Math.max(insets.bottom + 8, 12),
            backgroundColor: colors.surface,
            borderTopColor: colors.borderSubtle,
          },
        ]}
      >
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder={t('writeMessagePh')}
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border, color: colors.text }]}
          maxLength={2000}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('sendMessageBtn')}
          disabled={!draft.trim() || busy}
          onPress={() => void handleSend()}
          style={({ pressed }) => [
            styles.sendBtn,
            { backgroundColor: palette.royalBlue, opacity: !draft.trim() || busy ? 0.45 : pressed ? 0.84 : 1 },
          ]}
        >
          <Icon name="send" size={17} color="#FFFFFF" strokeWidth={2.2} />
        </Pressable>
      </View>
      <ReportSheet target={reporting} onClose={() => setReporting(null)} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  backBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  partnerBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 38, height: 38, borderRadius: 12, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  initials: { fontSize: 13.5, fontWeight: '800' },
  partnerName: { fontSize: 15, fontWeight: '700' },
  partnerHandle: { fontSize: 12, fontWeight: '600' },
  scrollContent: { padding: 16, gap: 10, flexGrow: 1 },
  dmProfileHero: {
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 14,
    gap: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginBottom: 6,
  },
  heroAvatar: { width: 64, height: 64, borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  heroInitials: { fontSize: 20, fontWeight: '800' },
  heroName: { fontSize: 16.5, fontWeight: '800', textAlign: 'center' },
  heroHandle: { fontSize: 13, fontWeight: '700', textAlign: 'center' },
  heroStats: { fontSize: 12.5, textAlign: 'center', marginTop: 2 },
  heroBio: { fontSize: 12.5, lineHeight: 17.5, textAlign: 'center', maxWidth: 320, marginTop: 2 },
  heroInterests: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: 4 },
  heroChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: StyleSheet.hairlineWidth },
  heroChipText: { fontSize: 11.5, fontWeight: '600' },
  emptyBox: { justifyContent: 'center', alignItems: 'center', paddingVertical: 28 },
  msgWrap: { flexDirection: 'row' },
  msgLeft: { justifyContent: 'flex-start' },
  msgRight: { justifyContent: 'flex-end' },
  bubble: { maxWidth: '82%', borderRadius: 18, paddingHorizontal: 13, paddingVertical: 9, gap: 5 },
  sharedCard: { borderRadius: 11, padding: 8, gap: 3 },
  msgText: { fontSize: 14, lineHeight: 19.5 },
  msgTime: { fontSize: 10.5, alignSelf: 'flex-end' },
  msgMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8 },
  composerBar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  input: { flex: 1, height: 42, borderRadius: 13, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12, fontSize: 14 },
  sendBtn: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});

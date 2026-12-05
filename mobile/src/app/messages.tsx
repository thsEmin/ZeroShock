import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Text, TextInput } from '../components/AppText';
import { Icon } from '../components/Icon';
import { Card, H2, Muted, Screen } from '../components/ui';
import type { PublicTravelerProfile } from '../data/badges';
import { useT } from '../i18n';
import { formatRelativeTime, useDirectMessages } from '../lib/communitySync';
import {
  normalizeUsername,
  searchCommunityTravelers,
  useOwnerPublicProfile,
} from '../lib/publicProfileSync';
import { useSession } from '../lib/session';
import { useTheme } from '../theme';

type ThreadSummary = {
  partnerUsername: string;
  partnerName: string;
  partnerAvatar?: string | null;
  lastText: string;
  lastAt: string;
  unread: number;
};

/** Direct Messages inbox listing active chats and searchable travelers to start a new chat. */
export default function MessagesScreen() {
  const { t, lang } = useT();
  const { colors, palette } = useTheme();
  const { session } = useSession();
  const ownerProfile = useOwnerPublicProfile(session);
  const { messages } = useDirectMessages(session);

  const [query, setQuery] = useState('');
  const [directory, setDirectory] = useState<PublicTravelerProfile[]>([]);

  useEffect(() => {
    let cancelled = false;
    searchCommunityTravelers(query, ownerProfile.username).then((rows) => {
      if (!cancelled) setDirectory(rows);
    });
    return () => {
      cancelled = true;
    };
  }, [query, ownerProfile.username]);

  const byUsername = useMemo(
    () => new Map(directory.map((d) => [d.username.toLowerCase(), d])),
    [directory]
  );

  const threads = useMemo<ThreadSummary[]>(() => {
    const me = normalizeUsername(ownerProfile.username);
    const map = new Map<string, ThreadSummary>();
    for (const m of messages) {
      const s = normalizeUsername(m.senderUsername);
      const r = normalizeUsername(m.recipientUsername);
      const partner = s === me ? r : s;
      if (!partner) continue;
      const existing = map.get(partner);
      const unreadInc = !m.isRead && r === me ? 1 : 0;
      const preview = m.content || (m.sharedPostId ? t('sharedPostPreview') : '');
      if (!existing || Date.parse(m.createdAt) >= Date.parse(existing.lastAt)) {
        const profile = byUsername.get(partner);
        map.set(partner, {
          partnerUsername: partner,
          partnerName: profile?.fullName ?? partner,
          partnerAvatar: profile?.avatarUrl,
          lastText: preview,
          lastAt: m.createdAt,
          unread: (existing?.unread ?? 0) + unreadInc,
        });
      } else if (unreadInc > 0) {
        existing.unread += unreadInc;
      }
    }
    const q = query.trim().toLowerCase();
    return [...map.values()]
      .filter((th) => !q || th.partnerUsername.includes(q) || th.partnerName.toLowerCase().includes(q))
      .sort((a, b) => Date.parse(b.lastAt) - Date.parse(a.lastAt));
  }, [messages, ownerProfile.username, byUsername, query, t]);

  const suggestedTravelers = useMemo(() => {
    const existingSet = new Set(threads.map((th) => th.partnerUsername));
    return directory.filter((d) => !existingSet.has(d.username)).slice(0, 12);
  }, [directory, threads]);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/community');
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
          <H2>{t('messagesTitle')}</H2>
        </View>
      </View>

      <View style={[styles.searchBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle }]}>
        <Icon name="search" size={16} color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('searchTravelersPh')}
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

      {threads.length > 0 && (
        <Card style={{ gap: 10 }}>
          {threads.map((th, idx) => {
            const initials =
              th.partnerName
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((p) => p[0]?.toUpperCase() ?? '')
                .join('') || 'U';
            return (
              <Pressable
                key={th.partnerUsername}
                accessibilityRole="button"
                onPress={() => router.push(`/dm?username=${encodeURIComponent(th.partnerUsername)}`)}
                style={({ pressed }) => [
                  styles.row,
                  idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.borderSubtle, paddingTop: 10 },
                  pressed && { opacity: 0.78 },
                ]}
              >
                <View style={[styles.avatar, { backgroundColor: colors.surfaceSubtle }]}>
                  {th.partnerAvatar ? (
                    <Image source={{ uri: th.partnerAvatar }} style={StyleSheet.absoluteFill} contentFit="cover" />
                  ) : (
                    <Text style={[styles.initials, { color: colors.text }]}>{initials}</Text>
                  )}
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={styles.rowTop}>
                    <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>{th.partnerName}</Text>
                    <Text style={[styles.time, { color: colors.textMuted }]}>
                      {formatRelativeTime(th.lastAt, lang)}
                    </Text>
                  </View>
                  <Text style={[styles.preview, { color: colors.textMuted }]} numberOfLines={1}>
                    {th.lastText}
                  </Text>
                </View>
                {th.unread > 0 && (
                  <View style={[styles.unreadBadge, { backgroundColor: palette.royalBlue }]}>
                    <Text style={styles.unreadText}>{th.unread}</Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </Card>
      )}

      <Card style={{ gap: 10 }}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {threads.length === 0 ? t('noMessagesYet') : t('startChatHint')}
        </Text>
        {threads.length === 0 && <Muted>{t('startChatHint')}</Muted>}
        {suggestedTravelers.map((tr, idx) => {
          const initials =
            tr.fullName
              .split(/\s+/)
              .filter(Boolean)
              .slice(0, 2)
              .map((p) => p[0]?.toUpperCase() ?? '')
              .join('') || 'U';
          return (
            <Pressable
              key={tr.username}
              accessibilityRole="button"
              onPress={() => router.push(`/dm?username=${encodeURIComponent(tr.username)}`)}
              style={({ pressed }) => [
                styles.row,
                idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.borderSubtle, paddingTop: 10 },
                pressed && { opacity: 0.78 },
              ]}
            >
              <View style={[styles.avatar, { backgroundColor: colors.surfaceSubtle }]}>
                {tr.avatarUrl ? (
                  <Image source={{ uri: tr.avatarUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
                ) : (
                  <Text style={[styles.initials, { color: colors.text }]}>{initials}</Text>
                )}
              </View>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>{tr.fullName}</Text>
                <Text style={[styles.handle, { color: palette.tealStrong }]} numberOfLines={1}>@{tr.username}</Text>
              </View>
              <View style={[styles.chatChip, { backgroundColor: colors.surfaceSubtle }]}>
                <Icon name="chat" size={15} color={colors.text} strokeWidth={1.9} />
              </View>
            </Pressable>
          );
        })}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  searchBox: { height: 42, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchInput: { flex: 1, fontSize: 14, height: '100%' },
  sectionTitle: { fontSize: 15, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  avatar: { overflow: 'hidden', width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  initials: { fontSize: 14, fontWeight: '800' },
  rowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  name: { flex: 1, fontSize: 14.5, fontWeight: '700' },
  handle: { fontSize: 12, fontWeight: '600' },
  time: { fontSize: 11.5, fontWeight: '600' },
  preview: { fontSize: 13 },
  unreadBadge: { minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center' },
  unreadText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  chatChip: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
});

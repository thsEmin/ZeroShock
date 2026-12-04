import { useEffect, useMemo, useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Text, TextInput } from './AppText';
import { Icon, type IconName } from './Icon';
import { Muted } from './ui';
import type { PublicTravelerProfile } from '../data/badges';
import type { CommunityPost } from '../data/communityPosts';
import { useT } from '../i18n';
import { showMessage } from '../lib/confirm';
import { normalizeUsername, searchCommunityTravelers } from '../lib/publicProfileSync';
import { useAppStore } from '../state/useAppStore';
import { useTheme } from '../theme';

type Props = {
  visible: boolean;
  post: CommunityPost | null;
  ownerUsername: string;
  onClose: () => void;
  onSendInApp: (recipient: PublicTravelerProfile, post: CommunityPost) => Promise<void>;
};

/** Modal for sending posts in-app (recent chats first, then followed, plus search) or via icon-only external share. */
export function SharePostModal({ visible, post, ownerUsername, onClose, onSendInApp }: Props) {
  const { t } = useT();
  const { colors, palette } = useTheme();
  const directMessages = useAppStore((s) => s.directMessages);
  const followingUsernames = useAppStore((s) => s.followingUsernames);

  const [query, setQuery] = useState('');
  const [directory, setDirectory] = useState<PublicTravelerProfile[]>([]);
  const [sentTo, setSentTo] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    searchCommunityTravelers(query, ownerUsername).then((rows) => {
      if (!cancelled) setDirectory(rows);
    });
    return () => {
      cancelled = true;
    };
  }, [visible, query, ownerUsername]);

  const orderedUsers = useMemo(() => {
    const me = normalizeUsername(ownerUsername);
    const recentOrder = new Map<string, number>();
    for (const m of directMessages) {
      const s = normalizeUsername(m.senderUsername);
      const r = normalizeUsername(m.recipientUsername);
      const partner = s === me ? r : s;
      if (!partner || partner === me) continue;
      const ts = Date.parse(m.createdAt) || 0;
      const prev = recentOrder.get(partner) ?? 0;
      if (ts > prev) recentOrder.set(partner, ts);
    }

    const followedSet = new Set(followingUsernames.map(normalizeUsername));
    const q = query.trim().toLowerCase();

    if (!q) {
      const dmList: PublicTravelerProfile[] = [];
      const followList: PublicTravelerProfile[] = [];
      for (const u of directory) {
        if (recentOrder.has(u.username)) dmList.push(u);
        else if (followedSet.has(u.username)) followList.push(u);
      }
      dmList.sort((a, b) => (recentOrder.get(b.username) ?? 0) - (recentOrder.get(a.username) ?? 0));
      return [...dmList, ...followList];
    }

    return [...directory]
      .sort((a, b) => {
        const aDm = recentOrder.get(a.username) ?? -1;
        const bDm = recentOrder.get(b.username) ?? -1;
        if (aDm !== bDm) return bDm - aDm;
        const aF = followedSet.has(a.username) ? 1 : 0;
        const bF = followedSet.has(b.username) ? 1 : 0;
        return bF - aF;
      })
      .slice(0, 20);
  }, [directory, directMessages, followingUsernames, ownerUsername, query]);

  if (!post) return null;

  const postUrl =
    typeof window !== 'undefined' && window.location?.origin
      ? `${window.location.origin}/community?post=${encodeURIComponent(post.id)}`
      : `https://zeroshock.app/community?post=${encodeURIComponent(post.id)}`;
  const shareText = `${post.authorName} (@${post.authorUsername}): ${post.content.slice(0, 180)}\n${postUrl}`;

  const openExternal = async (platform: 'whatsapp' | 'telegram' | 'x' | 'instagram') => {
    if (platform === 'whatsapp') {
      await Linking.openURL(`https://wa.me/?text=${encodeURIComponent(shareText)}`);
      return;
    }
    if (platform === 'telegram') {
      await Linking.openURL(
        `https://t.me/share/url?url=${encodeURIComponent(postUrl)}&text=${encodeURIComponent(post.content.slice(0, 160))}`
      );
      return;
    }
    if (platform === 'x') {
      await Linking.openURL(
        `https://twitter.com/intent/tweet?text=${encodeURIComponent(`${post.content.slice(0, 180)} ${postUrl}`)}`
      );
      return;
    }
    await Clipboard.setStringAsync(shareText);
    setCopied(true);
    showMessage('Instagram', t('copied'));
    await Linking.openURL('https://www.instagram.com/').catch(() => {});
  };

  const handleCopy = async () => {
    await Clipboard.setStringAsync(postUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSystemShare = async () => {
    try {
      await Share.share({ message: shareText, url: postUrl });
    } catch {
      // cancelled
    }
  };

  const shareButtons: { id: string; icon: IconName; label: string; onPress: () => void }[] = [
    { id: 'whatsapp', icon: 'whatsapp', label: 'WhatsApp', onPress: () => void openExternal('whatsapp') },
    { id: 'telegram', icon: 'telegram', label: 'Telegram', onPress: () => void openExternal('telegram') },
    { id: 'x', icon: 'xBrand', label: 'X', onPress: () => void openExternal('x') },
    { id: 'instagram', icon: 'instagram', label: 'Instagram', onPress: () => void openExternal('instagram') },
    { id: 'copy', icon: copied ? 'check' : 'copy', label: t('copyPostLink'), onPress: () => void handleCopy() },
    { id: 'more', icon: 'plus', label: t('systemShare'), onPress: () => void handleSystemShare() },
  ];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel={t('close')} />
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>{t('sharePostTitle')}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('close')}
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: colors.surfaceSubtle }]}
            >
              <Icon name="close" size={16} color={colors.textMuted} strokeWidth={2.2} />
            </Pressable>
          </View>

          <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>{t('shareInApp')}</Text>
          <View style={[styles.searchBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle }]}>
            <Icon name="search" size={15} color={colors.textMuted} />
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

          {orderedUsers.length === 0 ? (
            <View style={{ paddingVertical: 18, alignItems: 'center' }}>
              <Muted>{t('noTravelersFound')}</Muted>
            </View>
          ) : (
            <ScrollView style={styles.usersList} contentContainerStyle={{ gap: 8 }} keyboardShouldPersistTaps="handled">
              {orderedUsers.map((u, idx) => {
                const sent = sentTo.includes(u.username);
                return (
                  <View
                    key={u.username}
                    style={[
                      styles.userRow,
                      idx === 0 && { borderTopWidth: 0, paddingTop: 2 },
                      { borderTopColor: colors.borderSubtle },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.userName, { color: colors.text }]} numberOfLines={1}>{u.fullName}</Text>
                      <Text style={[styles.userHandle, { color: palette.tealStrong }]} numberOfLines={1}>@{u.username}</Text>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      disabled={sent}
                      onPress={async () => {
                        await onSendInApp(u, post);
                        setSentTo((prev) => [...prev, u.username]);
                      }}
                      style={[
                        styles.sendChip,
                        { backgroundColor: sent ? colors.surfaceSubtle : palette.royalBlue },
                      ]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: sent ? colors.textMuted : '#FFFFFF' }}>
                        {sent ? t('sharedSuccess') : t('sendActionBtn')}
                      </Text>
                    </Pressable>
                  </View>
                );
              })}
            </ScrollView>
          )}

          <Text style={[styles.sectionLabel, { color: colors.textMuted, marginTop: 4 }]}>{t('shareExternal')}</Text>
          <View style={styles.iconActionsRow}>
            {shareButtons.map((btn) => (
              <Pressable
                key={btn.id}
                accessibilityRole="button"
                accessibilityLabel={btn.label}
                onPress={btn.onPress}
                style={({ pressed }) => [
                  styles.iconShareBtn,
                  { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                  pressed && { opacity: 0.72 },
                ]}
              >
                <Icon
                  name={btn.icon}
                  size={20}
                  color={btn.id === 'copy' && copied ? palette.tealStrong : colors.text}
                  strokeWidth={1.8}
                />
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(10, 12, 20, 0.58)', justifyContent: 'center', padding: 18 },
  card: { borderRadius: 24, padding: 18, borderWidth: StyleSheet.hairlineWidth, gap: 10, width: '100%', maxWidth: 440, maxHeight: '85%', alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 17, fontWeight: '800' },
  closeBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  sectionLabel: { fontSize: 12, fontWeight: '700' },
  searchBox: { height: 38, borderRadius: 11, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchInput: { flex: 1, fontSize: 13.5, height: '100%' },
  usersList: { maxHeight: 190 },
  userRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth },
  userName: { fontSize: 13.5, fontWeight: '700' },
  userHandle: { fontSize: 12, fontWeight: '600' },
  sendChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 14 },
  iconActionsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingTop: 4 },
  iconShareBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

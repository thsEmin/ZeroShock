import { useEffect, useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Text, TextInput } from './AppText';
import { Icon } from './Icon';
import type { PublicTravelerProfile } from '../data/badges';
import type { CommunityPost } from '../data/communityPosts';
import { useT } from '../i18n';
import { showMessage } from '../lib/confirm';
import { searchCommunityTravelers } from '../lib/publicProfileSync';
import { useTheme } from '../theme';

type Props = {
  visible: boolean;
  post: CommunityPost | null;
  ownerUsername: string;
  onClose: () => void;
  onSendInApp: (recipient: PublicTravelerProfile, post: CommunityPost) => Promise<void>;
};

/** Modal for sharing a post inside ZeroShock DMs or to WhatsApp, Telegram, X, Instagram, or clipboard. */
export function SharePostModal({ visible, post, ownerUsername, onClose, onSendInApp }: Props) {
  const { t } = useT();
  const { colors, palette } = useTheme();
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<PublicTravelerProfile[]>([]);
  const [sentTo, setSentTo] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    searchCommunityTravelers(query, ownerUsername).then((rows) => {
      if (!cancelled) setUsers(rows.slice(0, 14));
    });
    return () => {
      cancelled = true;
    };
  }, [visible, query, ownerUsername]);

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
          </View>

          <ScrollView style={styles.usersList} contentContainerStyle={{ gap: 8 }} keyboardShouldPersistTaps="handled">
            {users.map((u) => {
              const sent = sentTo.includes(u.username);
              return (
                <View key={u.username} style={[styles.userRow, { borderTopColor: colors.borderSubtle }]}>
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
                      {sent ? t('sharedSuccess') : t('sendMessageBtn')}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </ScrollView>

          <Text style={[styles.sectionLabel, { color: colors.textMuted, marginTop: 4 }]}>{t('shareExternal')}</Text>
          <View style={styles.platformsGrid}>
            {[
              { id: 'whatsapp' as const, label: 'WhatsApp', bg: '#25D366', fg: '#FFFFFF' },
              { id: 'telegram' as const, label: 'Telegram', bg: '#229ED9', fg: '#FFFFFF' },
              { id: 'x' as const, label: 'X', bg: '#17161B', fg: '#FFFFFF' },
              { id: 'instagram' as const, label: 'Instagram', bg: '#E1306C', fg: '#FFFFFF' },
            ].map((p) => (
              <Pressable
                key={p.id}
                accessibilityRole="button"
                onPress={() => void openExternal(p.id)}
                style={({ pressed }) => [styles.platformBtn, { backgroundColor: p.bg }, pressed && { opacity: 0.82 }]}
              >
                <Text style={[styles.platformText, { color: p.fg }]}>{p.label}</Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.bottomActions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => void handleCopy()}
              style={({ pressed }) => [
                styles.secondaryBtn,
                { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                pressed && { opacity: 0.78 },
              ]}
            >
              <Icon name={copied ? 'check' : 'copy'} size={15} color={colors.text} />
              <Text style={[styles.secondaryText, { color: colors.text }]}>
                {copied ? t('copied') : t('copyPostLink')}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => void handleSystemShare()}
              style={({ pressed }) => [
                styles.secondaryBtn,
                { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                pressed && { opacity: 0.78 },
              ]}
            >
              <Icon name="external" size={15} color={colors.text} />
              <Text style={[styles.secondaryText, { color: colors.text }]}>{t('systemShare')}</Text>
            </Pressable>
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
  usersList: { maxHeight: 160 },
  userRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth },
  userName: { fontSize: 13.5, fontWeight: '700' },
  userHandle: { fontSize: 12, fontWeight: '600' },
  sendChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14 },
  platformsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  platformBtn: { flex: 1, minWidth: '45%', height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  platformText: { fontSize: 13, fontWeight: '700' },
  bottomActions: { flexDirection: 'row', gap: 8, marginTop: 2 },
  secondaryBtn: { flex: 1, height: 40, borderRadius: 11, borderWidth: StyleSheet.hairlineWidth, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  secondaryText: { fontSize: 12.5, fontWeight: '700' },
});

import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Text } from './AppText';
import { Icon } from './Icon';
import { Muted } from './ui';
import type { PublicTravelerProfile } from '../data/badges';
import { useT } from '../i18n';
import { fetchFollowList, toggleFollowTraveler, useOwnerPublicProfile } from '../lib/publicProfileSync';
import { useSession } from '../lib/session';
import { useAppStore } from '../state/useAppStore';
import { useTheme } from '../theme';

type Props = {
  visible: boolean;
  kind: 'followers' | 'following';
  target: PublicTravelerProfile | null;
  onClose: () => void;
};

/** Modal listing Followers or Following travelers with instant follow toggle and navigation to `/u`. */
export function FollowListModal({ visible, kind, target, onClose }: Props) {
  const { t } = useT();
  const { colors, palette } = useTheme();
  const { session } = useSession();
  const ownerProfile = useOwnerPublicProfile(session);
  const followingUsernames = useAppStore((s) => s.followingUsernames);
  const [loaded, setLoaded] = useState<{ key: string; rows: PublicTravelerProfile[] } | null>(null);
  const fetchKey = visible && target ? `${target.username}:${kind}:${followingUsernames.join(',')}` : '';

  useEffect(() => {
    if (!visible || !target || !fetchKey) return;
    let cancelled = false;
    fetchFollowList(target, kind, ownerProfile, followingUsernames).then((rows) => {
      if (!cancelled) setLoaded({ key: fetchKey, rows });
    });
    return () => {
      cancelled = true;
    };
  }, [visible, target, kind, ownerProfile, followingUsernames, fetchKey]);

  const loading = Boolean(fetchKey) && loaded?.key !== fetchKey;
  const list = loaded?.key === fetchKey ? loaded.rows : [];

  const baseTitle = kind === 'followers' ? t('followersTitle') : t('followingTitle');
  const title = loading ? baseTitle : `${baseTitle} (${list.length})`;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('close')}
        />
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('close')}
              onPress={onClose}
              style={({ pressed }) => [styles.closeBtn, { backgroundColor: colors.surfaceSubtle }, pressed && { opacity: 0.75 }]}
            >
              <Icon name="close" size={16} color={colors.textMuted} strokeWidth={2.2} />
            </Pressable>
          </View>

          {loading ? (
            <View style={styles.centerState}>
              <ActivityIndicator color={palette.royalBlue} />
            </View>
          ) : list.length === 0 ? (
            <View style={styles.centerState}>
              <Muted>{t('noFollowUsers')}</Muted>
            </View>
          ) : (
            <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollInner}>
              {list.map((u) => {
                const isSelf = u.username === ownerProfile.username;
                const isFollowing = followingUsernames.includes(u.username);
                const initials =
                  u.fullName
                    .split(/\s+/)
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((p) => p[0]?.toUpperCase() ?? '')
                    .join('') || 'U';
                return (
                  <View key={u.username} style={[styles.row, { borderTopColor: colors.borderSubtle }]}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        onClose();
                        router.push(`/u?username=${encodeURIComponent(u.username)}`);
                      }}
                      style={({ pressed }) => [styles.rowMain, pressed && { opacity: 0.78 }]}
                    >
                      <View style={[styles.avatar, { backgroundColor: colors.surfaceSubtle }]}>
                        {u.avatarUrl ? (
                          <Image source={{ uri: u.avatarUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
                        ) : (
                          <Text style={[styles.initials, { color: colors.text }]}>{initials}</Text>
                        )}
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>{u.fullName}</Text>
                        <Text style={[styles.handle, { color: palette.tealStrong }]} numberOfLines={1}>@{u.username}</Text>
                      </View>
                    </Pressable>
                    {!isSelf && (
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => void toggleFollowTraveler(u, session)}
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
                        <Text style={[styles.followText, { color: isFollowing ? colors.text : '#FFFFFF' }]}>
                          {isFollowing ? t('followingBtn') : t('followBtn')}
                        </Text>
                      </Pressable>
                    )}
                  </View>
                );
              })}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 12, 20, 0.58)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '76%',
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerState: {
    paddingVertical: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    maxHeight: 380,
  },
  scrollInner: {
    paddingHorizontal: 18,
    paddingBottom: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  initials: {
    fontSize: 14,
    fontWeight: '800',
  },
  name: {
    fontSize: 14,
    fontWeight: '700',
  },
  handle: {
    fontSize: 12,
    fontWeight: '700',
  },
  followBtn: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  followText: {
    fontSize: 12,
    fontWeight: '700',
  },
});

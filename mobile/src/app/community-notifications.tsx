import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Text } from '../components/AppText';
import { Icon, type IconName } from '../components/Icon';
import { Card, EmptyState, H2, Muted, Screen } from '../components/ui';
import type { CommunityNotificationKind } from '../data/communityPosts';
import { useT, type StringKey } from '../i18n';
import { formatRelativeTime, useCommunityNotifications } from '../lib/communitySync';
import { useSession } from '../lib/session';
import { answerFollowRequest } from '../lib/social';
import { useTheme } from '../theme';

const KIND_META: Record<CommunityNotificationKind, { icon: IconName; label: StringKey }> = {
  follow_request: { icon: 'userPlus', label: 'notifFollowRequest' },
  follow_accepted: { icon: 'check', label: 'notifFollowAccepted' },
  post_like: { icon: 'heart', label: 'notifPostLike' },
  post_comment: { icon: 'messageCircle', label: 'notifPostComment' },
  post_repost: { icon: 'repeat', label: 'notifPostRepost' },
  post_mention: { icon: 'users', label: 'notifPostMention' },
  post_share: { icon: 'share', label: 'notifPostShare' },
  moderation: { icon: 'shield', label: 'notifModeration' },
};

/** Community notifications screen combining private-account follow requests and post activity. */
export default function CommunityNotificationsScreen() {
  const { t, tf, lang } = useT();
  const { colors, palette } = useTheme();
  const { session } = useSession();
  const { incomingRequests, notifications, unreadCount, markAllRead } = useCommunityNotifications(session);

  const visibleNotifs = notifications.filter((n) => n.kind !== 'follow_request');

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
          <H2>{t('communityNotifsTitle')}</H2>
        </View>
        {unreadCount > 0 && visibleNotifs.length > 0 && (
          <Pressable
            accessibilityRole="button"
            onPress={() => void markAllRead()}
            style={({ pressed }) => [
              styles.markReadBtn,
              { backgroundColor: colors.surfaceSubtle },
              pressed && { opacity: 0.75 },
            ]}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.link }}>{t('markAllRead')}</Text>
          </Pressable>
        )}
      </View>

      {incomingRequests.length > 0 && (
        <Card style={{ gap: 10 }}>
          <View>
            <Text style={[styles.cardTitle, { color: colors.text }]}>{t('followRequestsTitle')}</Text>
            <Muted>{tf('followRequestsCount', { n: incomingRequests.length })}</Muted>
          </View>
          {incomingRequests.map((r, idx) => (
            <View
              key={r.username}
              style={[
                styles.requestRow,
                idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.borderSubtle, paddingTop: 10 },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push(`/u?username=${encodeURIComponent(r.username)}`)}
                style={({ pressed }) => [{ flex: 1, gap: 2 }, pressed && { opacity: 0.72 }]}
              >
                <Text style={[styles.actorName, { color: colors.text }]} numberOfLines={1}>
                  {r.fullName}
                </Text>
                <Text style={{ fontSize: 12, fontWeight: '600', color: palette.tealStrong }}>
                  @{r.username}
                </Text>
                <Muted>{t('notifFollowRequest')}</Muted>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => void answerFollowRequest(r, true, session)}
                style={({ pressed }) => [
                  styles.reqBtn,
                  { backgroundColor: palette.royalBlue },
                  pressed && { opacity: 0.82 },
                ]}
              >
                <Text style={[styles.reqBtnText, { color: '#FFFFFF' }]}>{t('acceptBtn')}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => void answerFollowRequest(r, false, session)}
                style={({ pressed }) => [
                  styles.reqBtn,
                  { backgroundColor: colors.surfaceSubtle, borderWidth: 1, borderColor: colors.border },
                  pressed && { opacity: 0.82 },
                ]}
              >
                <Text style={[styles.reqBtnText, { color: colors.text }]}>{t('declineBtn')}</Text>
              </Pressable>
            </View>
          ))}
        </Card>
      )}

      {visibleNotifs.length === 0 && incomingRequests.length === 0 ? (
        <EmptyState icon="bell" message={t('noCommunityNotifs')} />
      ) : visibleNotifs.length > 0 ? (
        <Card style={{ gap: 10 }}>
          {visibleNotifs.map((n, idx) => {
            const meta = KIND_META[n.kind];
            return (
              <Pressable
                key={n.id}
                accessibilityRole="button"
                onPress={() => {
                  if (n.kind === 'moderation') return;
                  if (n.postId) router.push('/community');
                  else router.push(`/u?username=${encodeURIComponent(n.actorUsername)}`);
                }}
                style={({ pressed }) => [
                  styles.notifRow,
                  idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.borderSubtle, paddingTop: 10 },
                  pressed && { opacity: 0.76 },
                ]}
              >
                <View style={[styles.iconCircle, { backgroundColor: colors.surfaceSubtle }]}>
                  <Icon
                    name={meta.icon}
                    size={16}
                    color={n.kind === 'post_like' ? '#E70000' : palette.royalBlue}
                    strokeWidth={2}
                  />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.notifText, { color: colors.text }]}>
                    <Text style={{ fontWeight: '700' }}>{n.actorName}</Text>{' '}
                    <Text style={{ color: colors.textMuted }}>{t(meta.label)}</Text>
                  </Text>
                  {!!n.preview && (
                    <Text style={{ fontSize: 12.5, color: colors.textMuted }} numberOfLines={2}>
                      “{n.preview}”
                    </Text>
                  )}
                  <Text style={{ fontSize: 11.5, color: colors.textMuted }}>
                    @{n.actorUsername} · {formatRelativeTime(n.createdAt, lang)}
                  </Text>
                </View>
                {!n.isRead && <View style={[styles.unreadDot, { backgroundColor: palette.royalBlue }]} />}
              </Pressable>
            );
          })}
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  markReadBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  requestRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  actorName: { fontSize: 14, fontWeight: '700' },
  reqBtn: { height: 32, paddingHorizontal: 11, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  reqBtnText: { fontSize: 12, fontWeight: '700' },
  notifRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  iconCircle: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  notifText: { fontSize: 13.5, lineHeight: 19 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, marginTop: 6 },
});

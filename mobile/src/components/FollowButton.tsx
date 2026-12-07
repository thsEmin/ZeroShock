import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Text } from './AppText';
import { openGuestPrompt } from './GuestAuth';
import { Icon, type IconName } from './Icon';
import type { PublicTravelerProfile } from '../data/badges';
import { useT, type StringKey } from '../i18n';
import { useSession } from '../lib/session';
import { relationshipFrom, toggleFollowTraveler, type Relationship } from '../lib/social';
import { useAppStore } from '../state/useAppStore';
import { useTheme } from '../theme';

const LOOK: Record<Exclude<Relationship, 'self'>, { label: StringKey; icon: IconName; filled: boolean }> = {
  follow: { label: 'followBtn', icon: 'userPlus', filled: true },
  followBack: { label: 'followBackBtn', icon: 'userPlus', filled: true },
  requested: { label: 'requestedBtn', icon: 'send', filled: false },
  following: { label: 'followingBtn', icon: 'check', filled: false },
  friends: { label: 'friendsBtn', icon: 'check', filled: false },
};

/** Follow / Follow back / Requested / Following / Friends, for any traveler. Nothing for yourself. */
export function FollowButton({
  target,
  size = 'md',
  showUserPlus = false,
}: {
  target: PublicTravelerProfile;
  size?: 'sm' | 'md';
  showUserPlus?: boolean;
}) {
  const { t } = useT();
  const { colors, palette } = useTheme();
  const { session } = useSession();
  const relation = useAppStore((s) => relationshipFrom(s, target.username));
  const blocked = useAppStore((s) => s.blockedUsernames.includes(target.username));
  const [busy, setBusy] = useState(false);
  if (relation === 'self' || blocked) return null;
  const look = LOOK[relation];
  const fg = look.filled ? '#FFFFFF' : colors.text;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy }}
      disabled={busy}
      onPress={async () => {
        // Following is an account feature: guests sign in first.
        if (!session) {
          openGuestPrompt('save');
          return;
        }
        setBusy(true);
        await toggleFollowTraveler(target, session);
        setBusy(false);
      }}
      style={({ pressed }) => [
        size === 'md' ? styles.md : styles.sm,
        {
          backgroundColor: look.filled ? palette.royalBlue : colors.surfaceSubtle,
          borderWidth: look.filled ? 0 : 1,
          borderColor: colors.border,
        },
        (pressed || busy) && { opacity: 0.82 },
      ]}
    >
      {(size === 'md' || (showUserPlus && (relation === 'follow' || relation === 'followBack'))) && (
        <Icon name={look.icon} size={size === 'md' ? 15 : 13} color={fg} strokeWidth={2} />
      )}
      <Text style={[size === 'md' ? styles.mdText : styles.smText, { color: fg }]} numberOfLines={1}>
        {t(look.label)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  md: { height: 38, paddingHorizontal: 16, borderRadius: 19, flexDirection: 'row', alignItems: 'center', gap: 7 },
  mdText: { fontSize: 13.5, fontWeight: '700' },
  sm: { height: 32, paddingHorizontal: 12, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  smText: { fontSize: 12.5, fontWeight: '700' },
});

import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, TextInput } from './AppText';
import { useT, type StringKey } from '../i18n';
import { isUsernameAvailable, normalizeUsername, USERNAME_MAX, usernameProblem, type UsernameProblem } from '../lib/publicProfileSync';
import { useTheme } from '../theme';

export type UsernameStatus = 'invalid' | 'checking' | 'available' | 'taken' | 'unknown';

const PROBLEM_TEXT: Record<UsernameProblem, StringKey> = {
  empty: 'usernameErrEmpty',
  tooLong: 'usernameErrTooLong',
  chars: 'usernameErrChars',
  dotEdge: 'usernameErrDotEdge',
  doubleDot: 'usernameErrDoubleDot',
};

/** Shows why a username can't be used, or whether it is free. `unknown`: the check failed (offline). */
export function useUsernameStatus(value: string, ownUsername?: string): { status: UsernameStatus; message: StringKey | null } {
  const clean = normalizeUsername(value);
  const problem = usernameProblem(clean);
  const isOwn = !!ownUsername && clean === normalizeUsername(ownUsername);
  const [checked, setChecked] = useState<{ name: string; free: boolean | null } | null>(null);

  useEffect(() => {
    if (problem || isOwn) return;
    let active = true;
    const timer = setTimeout(() => {
      isUsernameAvailable(clean).then((free) => { if (active) setChecked({ name: clean, free }); });
    }, 400);
    return () => { active = false; clearTimeout(timer); };
  }, [clean, problem, isOwn]);

  if (problem) return { status: 'invalid', message: value ? PROBLEM_TEXT[problem] : null };
  if (isOwn) return { status: 'available', message: null };
  if (checked?.name !== clean) return { status: 'checking', message: 'usernameChecking' };
  if (checked.free === null) return { status: 'unknown', message: 'usernameCheckFailed' };
  return checked.free ? { status: 'available', message: 'usernameAvailable' } : { status: 'taken', message: 'usernameTaken' };
}

type Props = {
  value: string;
  onChangeText: (v: string) => void;
  /** The person's current name counts as free. */
  ownUsername?: string;
  editable?: boolean;
  /** Error from the form (for example after a failed submit). */
  error?: string | null;
  onSubmitEditing?: () => void;
};

/** `@username` input with Instagram's rules and a live "is it free?" check. */
export function UsernameField({ value, onChangeText, ownUsername, editable = true, error, onSubmitEditing }: Props) {
  const { t } = useT();
  const { colors, palette } = useTheme();
  const { status, message } = useUsernameStatus(value, ownUsername);
  const bad = !!error || status === 'taken' || (status === 'invalid' && !!value);
  const good = !error && status === 'available' && !!message;
  const shown = error ?? (message ? t(message) : t('usernameHint'));

  return (
    <View style={{ gap: 6 }}>
      <View
        style={[
          styles.box,
          { borderColor: colors.border, backgroundColor: colors.surface },
          bad && { borderColor: palette.coralStrong, backgroundColor: palette.coralTint },
        ]}
      >
        <Text style={[styles.at, { color: colors.textMuted }]}>@</Text>
        <TextInput
          value={value}
          // Usernames are lowercase; typed capitals become small letters, as on Instagram.
          onChangeText={(v) => onChangeText(v.replace(/^@+/, '').toLowerCase().slice(0, USERNAME_MAX + 5))}
          placeholder="username"
          placeholderTextColor={colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username-new"
          spellCheck={false}
          editable={editable}
          returnKeyType="next"
          onSubmitEditing={onSubmitEditing}
          accessibilityLabel={t('usernameLabel')}
          style={[styles.input, { color: colors.text }]}
        />
      </View>
      <Text
        accessibilityLiveRegion="polite"
        style={[styles.note, { color: bad ? palette.coralStrong : good ? palette.tealStrong : colors.textMuted }]}
      >
        {shown}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { height: 46, borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 2 },
  at: { fontSize: 15, fontWeight: '600' },
  input: { flex: 1, height: '100%', fontSize: 15 },
  note: { fontSize: 12, lineHeight: 16 },
});

import { StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { Icon } from './Icon';
import { useT, type StringKey } from '../i18n';
import { useAccountStatus } from '../lib/moderation';
import { useSession } from '../lib/session';
import { useTheme } from '../theme';

const AZ_MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avqust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'];
const LOCALE = { en: 'en-GB', ru: 'ru-RU' } as const;

const COPY: Record<'limited' | 'suspended' | 'banned', { title: StringKey; body: StringKey }> = {
  limited: { title: 'accountLimitedTitle', body: 'accountLimitedBody' },
  suspended: { title: 'accountSuspendedTitle', body: 'accountSuspendedBody' },
  banned: { title: 'accountBannedTitle', body: 'accountBannedBody' },
};

/** Tells the signed-in person when moderation has limited what they can do in the community. */
export function AccountStatusBanner() {
  const { t, tf, lang } = useT();
  const { colors } = useTheme();
  const { session } = useSession();
  const { status, until, reason } = useAccountStatus(session);
  if (status === 'active') return null;

  const copy = COPY[status];
  let date = '';
  if (until) {
    const d = new Date(until);
    date = lang === 'az'
      ? `${d.getDate()} ${AZ_MONTHS[d.getMonth()]}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
      : d.toLocaleString(LOCALE[lang], { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  }

  return (
    <View
      accessibilityRole="alert"
      style={[styles.box, { backgroundColor: colors.surfaceSubtle, borderColor: '#E7000055' }]}
    >
      <Icon name="shield" size={18} color="#E70000" strokeWidth={2} />
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={[styles.title, { color: colors.text }]}>{t(copy.title)}</Text>
        <Text style={[styles.body, { color: colors.textMuted }]}>
          {t(copy.body)}
          {date ? ` ${tf('accountStatusUntil', { date })}` : ''}
        </Text>
        {!!reason && <Text style={[styles.body, { color: colors.textMuted }]}>{tf('accountStatusReason', { reason })}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', gap: 10, borderWidth: 1, borderRadius: 14, padding: 12 },
  title: { fontSize: 14, fontWeight: '800' },
  body: { fontSize: 12.5, lineHeight: 18 },
});

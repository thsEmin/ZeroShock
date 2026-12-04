// Country badge coins: the grid with a "how to earn" popup, and the summary card shown with the other badges.
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { Card, CountryFlag, Muted } from './ui';
import { COUNTRY_BADGE_TOTAL, countryBadgeById, unvisitedBadges, type CountryBadge } from '../data/countryBadges';
import { TIER_STYLE } from '../data/badges';
import { pick, useT } from '../i18n';
import { showMessage } from '../lib/confirm';
import { useTheme } from '../theme';

export function CountryBadgeGrid({ items, flags }: { items: CountryBadge[]; flags?: boolean }) {
  const { t, tf, lang } = useT();
  const { colors, isDark } = useTheme();

  const explain = (b: CountryBadge) =>
    showMessage(
      [
        pick(b.howToEarn, lang),
        `${t('progressLabel')}: ${tf('badgesEarnedCount', { n: b.current, total: b.target })}`,
        pick(TIER_STYLE[b.difficulty].label, lang),
      ].join('\n\n'),
      `${b.icon} ${pick(b.title, lang)}`,
      b.unlocked ? 'success' : 'info',
    );

  return (
    <View style={styles.grid}>
      {items.map((b) => {
        const tier = TIER_STYLE[b.difficulty];
        return (
          <Pressable
            key={b.id}
            accessibilityRole="button"
            accessibilityLabel={`${pick(b.title, lang)}, ${b.unlocked ? t('badgeUnlocked') : t('badgeLocked')}`}
            onPress={() => explain(b)}
            style={({ pressed }) => [styles.item, pressed && { opacity: 0.8, transform: [{ scale: 0.95 }] }]}
          >
            <View
              style={[
                styles.coin,
                b.unlocked
                  ? { backgroundColor: isDark ? tier.darkBgTint : tier.bgTint, borderColor: tier.ring }
                  : { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle },
              ]}
            >
              <Text style={[styles.icon, !b.unlocked && styles.faded]}>{b.icon}</Text>
              {flags && <View style={styles.flag}><CountryFlag code={b.country} size="sm" /></View>}
            </View>
            <Text style={[styles.name, { color: b.unlocked ? colors.text : colors.textMuted }]} numberOfLines={2}>
              {pick(b.title, lang)}
            </Text>
            {!b.unlocked && b.target > 1 && <Muted style={styles.count}>{b.current} / {b.target}</Muted>}
          </Pressable>
        );
      })}
    </View>
  );
}

const fromIds = (ids: string[]) => ids.map(countryBadgeById).filter((b): b is CountryBadge => b !== null);

/** Adds the country badges to the counts of the general ones. */
export const withCountryCounts = (ids: string[], n: number, total: number) => ({ n: n + fromIds(ids).length, total: total + COUNTRY_BADGE_TOTAL });

/**
 * Country badges from stored ids: the earned ones first, then every country still to visit.
 * `limit` shows a preview; the owner can open the full page from here.
 */
export function CountryBadgesCard({ ids, owner, limit }: { ids: string[]; owner: boolean; limit?: number }) {
  const { t, tf } = useT();
  const { colors } = useTheme();
  const earned = fromIds(ids);
  const countryCount = new Set(earned.map((b) => b.country)).size;
  const items = [...earned, ...unvisitedBadges(earned)];

  return (
    <Card style={{ gap: 12 }}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.text }]}>{t('countryBadgesTitle')}</Text>
          <Muted>{tf('countryBadgesSub', { n: countryCount, b: earned.length })}</Muted>
        </View>
        {owner && (
          <Pressable accessibilityRole="button" onPress={() => router.push('/passport')} style={({ pressed }) => [styles.open, pressed && { opacity: 0.72 }]}>
            <Text style={[styles.link, { color: colors.link }]}>{t('countryBadgesOpen')}</Text>
          </Pressable>
        )}
      </View>
      <CountryBadgeGrid items={limit ? items.slice(0, limit) : items} flags />
    </Card>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 18, columnGap: 10 },
  item: { width: '31%', minWidth: 88, alignItems: 'center', gap: 6 },
  coin: { width: 68, height: 68, borderRadius: 34, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  icon: { fontSize: 28, lineHeight: 36 },
  faded: { opacity: 0.35 },
  flag: { position: 'absolute', right: -8, bottom: -2 },
  name: { fontSize: 12.5, fontWeight: '700', textAlign: 'center', lineHeight: 16 },
  count: { fontSize: 11.5 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontSize: 16, fontWeight: '700' },
  open: { paddingHorizontal: 10, paddingVertical: 6 },
  link: { fontSize: 13.5, fontWeight: '700' },
});

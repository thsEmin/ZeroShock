import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { BadgeEmblem } from './BadgeEmblem';
import { BadgeModal } from './BadgeModal';
import { TIER_STYLE, type BadgeDef, type BadgeProgress } from '../data/badges';
import { pick, useT } from '../i18n';
import { useTheme } from '../theme';

export type BadgeItem = { badge: BadgeDef; progress: BadgeProgress };

/** Shared interactive badge grid for both private and public profiles; tapping zooms a badge with instructions. */
export function BadgesGrid({ items }: { items: BadgeItem[] }) {
  const { lang } = useT();
  const { colors, isDark } = useTheme();
  const [selected, setSelected] = useState<BadgeItem | null>(null);

  return (
    <>
      <View style={styles.grid}>
        {items.map((item) => {
          const { badge, progress } = item;
          const tier = TIER_STYLE[badge.difficulty];
          return (
            <Pressable
              key={badge.id}
              accessibilityRole="button"
              accessibilityLabel={pick(badge.title, lang)}
              onPress={() => setSelected(item)}
              style={({ pressed }) => [
                styles.tile,
                {
                  backgroundColor: progress.unlocked
                    ? (isDark ? tier.darkBgTint : tier.bgTint)
                    : colors.surfaceSubtle,
                  borderColor: progress.unlocked ? tier.ring : colors.borderSubtle,
                },
                pressed && { opacity: 0.84, transform: [{ scale: 0.97 }] },
              ]}
            >
              <BadgeEmblem id={badge.id} difficulty={badge.difficulty} unlocked={progress.unlocked} size={52} />
              <Text style={[styles.name, { color: colors.text }]} numberOfLines={2}>
                {pick(badge.title, lang)}
              </Text>
              <View style={[styles.tierTag, { backgroundColor: colors.surface }]}>
                <Text
                  style={[
                    styles.tierTagText,
                    { color: progress.unlocked ? tier.primary : colors.textMuted },
                  ]}
                  numberOfLines={1}
                >
                  {pick(tier.label, lang)}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <BadgeModal
        badge={selected?.badge ?? null}
        progress={selected?.progress ?? null}
        onClose={() => setSelected(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tile: {
    width: '48%',
    flexGrow: 1,
    minWidth: 136,
    borderRadius: 18,
    borderWidth: 1,
    padding: 12,
    alignItems: 'center',
    gap: 8,
  },
  name: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 17,
  },
  tierTag: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  tierTagText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
});

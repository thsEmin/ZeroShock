import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { BadgeEmblem } from './BadgeEmblem';
import { BadgeModal } from './BadgeModal';
import { type BadgeDef, type BadgeProgress } from '../data/badges';
import { pick, useT } from '../i18n';
import { useTheme } from '../theme';

export type BadgeItem = { badge: BadgeDef; progress: BadgeProgress };

/** Clean 3-column circular coin badge grid; supports optional preview limit (prioritizing unlocked coins). */
export function BadgesGrid({ items, limit, columns = 3 }: { items: BadgeItem[]; limit?: number; columns?: 3 | 4 }) {
  const { lang } = useT();
  const { colors } = useTheme();
  const [selected, setSelected] = useState<BadgeItem | null>(null);

  const visibleItems = useMemo(() => {
    if (!limit || items.length <= limit) return items;
    const sorted = [...items].sort((a, b) => Number(b.progress.unlocked) - Number(a.progress.unlocked));
    return sorted.slice(0, limit);
  }, [items, limit]);

  return (
    <>
      <View style={styles.grid}>
        {visibleItems.map((item) => {
          const { badge, progress } = item;
          return (
            <Pressable
              key={badge.id}
              accessibilityRole="button"
              accessibilityLabel={pick(badge.title, lang)}
              onPress={() => setSelected(item)}
              style={({ pressed }) => [
                styles.item,
                columns === 4 ? styles.fourColumnItem : undefined,
                pressed && { opacity: 0.8, transform: [{ scale: 0.95 }] },
              ]}
            >
              <BadgeEmblem id={badge.id} difficulty={badge.difficulty} unlocked={progress.unlocked} size={columns === 4 ? 56 : 70} />
              <Text
                style={[
                  styles.name,
                  { color: progress.unlocked ? colors.text : colors.textMuted },
                ]}
                numberOfLines={2}
              >
                {pick(badge.title, lang)}
              </Text>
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
    rowGap: 18,
    columnGap: 10,
    justifyContent: 'flex-start',
  },
  item: {
    width: '31%',
    minWidth: 88,
    alignItems: 'center',
    gap: 8,
  },
  fourColumnItem: { width: '22%', minWidth: 0 },
  name: {
    fontSize: 12.5,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 16,
  },
});

import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { BadgeEmblem } from './BadgeEmblem';
import { BadgeModal } from './BadgeModal';
import { type BadgeDef, type BadgeProgress } from '../data/badges';
import { pick, useT } from '../i18n';
import { useTheme } from '../theme';

export type BadgeItem = { badge: BadgeDef; progress: BadgeProgress };

/** Compact, card-free side-by-side badge grid; tapping any badge opens the animated zoom modal. */
export function BadgesGrid({ items }: { items: BadgeItem[] }) {
  const { lang } = useT();
  const { colors } = useTheme();
  const [selected, setSelected] = useState<BadgeItem | null>(null);

  return (
    <>
      <View style={styles.grid}>
        {items.map((item) => {
          const { badge, progress } = item;
          return (
            <Pressable
              key={badge.id}
              accessibilityRole="button"
              accessibilityLabel={pick(badge.title, lang)}
              onPress={() => setSelected(item)}
              style={({ pressed }) => [
                styles.item,
                pressed && { opacity: 0.78, transform: [{ scale: 0.95 }] },
              ]}
            >
              <BadgeEmblem id={badge.id} difficulty={badge.difficulty} unlocked={progress.unlocked} size={50} />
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
    gap: 10,
    justifyContent: 'flex-start',
  },
  item: {
    width: '22.5%',
    minWidth: 72,
    flexGrow: 0,
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 2,
    gap: 6,
  },
  name: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 14,
  },
});

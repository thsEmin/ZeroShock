import { useEffect, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { BadgeEmblem } from './BadgeEmblem';
import { Icon } from './Icon';
import { TIER_STYLE, type BadgeDef, type BadgeProgress } from '../data/badges';
import { pick, useT } from '../i18n';
import { useTheme } from '../theme';

type Props = {
  badge: BadgeDef | null;
  progress: BadgeProgress | null;
  onClose: () => void;
};

/**
 * 3D animated badge detail modal: spins and pops the circular coin in 3D perspective.
 * Displays check icon next to unlocked badge titles or lock icon next to locked titles.
 */
export function BadgeModal({ badge, progress, onClose }: Props) {
  const { t, lang } = useT();
  const { colors, palette, isDark } = useTheme();
  const [anim] = useState(() => new Animated.Value(0));
  const [spin] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!badge) return;
    anim.setValue(0);
    spin.setValue(0);
    const native = Platform.OS !== 'web';
    Animated.parallel([
      Animated.spring(anim, {
        toValue: 1,
        friction: 6,
        tension: 78,
        useNativeDriver: native,
      }),
      Animated.timing(spin, {
        toValue: 1,
        duration: 620,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: native,
      }),
    ]).start();
  }, [badge, anim, spin]);

  if (!badge || !progress) return null;

  const tier = TIER_STYLE[badge.difficulty];
  const pct = progress.target > 0 ? Math.min(100, Math.round((progress.current / progress.target) * 100)) : 0;

  const cardScale = anim.interpolate({ inputRange: [0, 1], outputRange: [0.68, 1] });
  const emblemScale = anim.interpolate({
    inputRange: [0, 0.7, 1],
    outputRange: [0.35, 1.14, 1],
    easing: Easing.out(Easing.cubic),
  });
  const rotateY = spin.interpolate({ inputRange: [0, 1], outputRange: ['-180deg', '0deg'] });
  const rotateX = spin.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['20deg', '-8deg', '0deg'] });
  const opacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });

  return (
    <Modal visible={Boolean(badge)} transparent animationType="none" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('close')}
        />
        <Animated.View style={[styles.cardWrap, { opacity, transform: [{ scale: cardScale }] }]}>
          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderSubtle,
              },
            ]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('close')}
              onPress={onClose}
              style={({ pressed }) => [
                styles.closeBtn,
                { backgroundColor: colors.surfaceSubtle },
                pressed && { opacity: 0.75 },
              ]}
            >
              <Icon name="close" size={16} color={colors.textMuted} strokeWidth={2.2} />
            </Pressable>

            <Animated.View
              style={[
                styles.halo,
                {
                  transform: [
                    { perspective: 900 },
                    { rotateY },
                    { rotateX },
                    { scale: emblemScale },
                  ],
                },
              ]}
            >
              <BadgeEmblem id={badge.id} difficulty={badge.difficulty} unlocked={progress.unlocked} size={132} />
            </Animated.View>

            <Text style={[styles.tierText, { color: progress.unlocked ? tier.primary : colors.textMuted }]}>
              {pick(tier.label, lang)}
            </Text>

            <View style={styles.titleRow}>
              <Text style={[styles.title, { color: colors.text }]}>{pick(badge.title, lang)}</Text>
              {progress.unlocked ? (
                <View style={[styles.doneCircle, { backgroundColor: isDark ? palette.lime : '#16A34A' }]}>
                  <Icon name="check" size={12} color={isDark ? '#17161B' : '#FFFFFF'} strokeWidth={2.8} />
                </View>
              ) : (
                <Icon name="lock" size={17} color={colors.textMuted} strokeWidth={2} />
              )}
            </View>

            <Text style={[styles.tagline, { color: colors.textMuted }]}>{pick(badge.tagline, lang)}</Text>

            <View style={[styles.guideBox, { borderTopColor: colors.borderSubtle }]}>
              <Text style={[styles.guideHeading, { color: colors.text }]}>{t('howToEarn')}</Text>
              <Text style={[styles.guideBody, { color: colors.textMuted }]}>{pick(badge.howToEarn, lang)}</Text>
              <View style={styles.progressMeta}>
                <Text style={[styles.progressLabel, { color: colors.textMuted }]}>{t('progressLabel')}</Text>
                <Text style={[styles.progressNum, { color: colors.text }]}>
                  {progress.current} / {progress.target}
                </Text>
              </View>
              <View style={[styles.track, { backgroundColor: colors.borderSubtle }]}>
                <View
                  style={[
                    styles.fill,
                    {
                      width: `${pct}%`,
                      backgroundColor: progress.unlocked ? tier.primary : palette.royalBlue,
                    },
                  ]}
                />
              </View>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 12, 20, 0.64)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 22,
  },
  cardWrap: {
    width: '100%',
    maxWidth: 380,
  },
  card: {
    borderRadius: 26,
    padding: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    gap: 10,
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 4,
  },
  halo: {
    width: 144,
    height: 144,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  tierText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 12,
  },
  doneCircle: {
    width: 21,
    height: 21,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  tagline: {
    fontSize: 13.5,
    lineHeight: 19,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  guideBox: {
    width: '100%',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 14,
    gap: 8,
    marginTop: 6,
  },
  guideHeading: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  guideBody: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  progressMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  progressLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  progressNum: {
    fontSize: 12,
    fontWeight: '700',
  },
  track: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 4,
  },
});

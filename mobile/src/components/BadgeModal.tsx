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
 * Animated modal that zooms in a custom SVG badge emblem when tapped
 * and explains how to unlock it underneath.
 */
export function BadgeModal({ badge, progress, onClose }: Props) {
  const { t, lang } = useT();
  const { colors, palette, isDark } = useTheme();
  const [anim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!badge) return;
    anim.setValue(0);
    Animated.spring(anim, {
      toValue: 1,
      friction: 6,
      tension: 82,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [badge, anim]);

  if (!badge || !progress) return null;

  const tier = TIER_STYLE[badge.difficulty];
  const pct = progress.target > 0 ? Math.min(100, Math.round((progress.current / progress.target) * 100)) : 0;

  const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] });
  const emblemScale = anim.interpolate({
    inputRange: [0, 0.7, 1],
    outputRange: [0.35, 1.12, 1],
    easing: Easing.out(Easing.cubic),
  });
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
        <Animated.View style={[styles.cardWrap, { opacity, transform: [{ scale }] }]}>
          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: progress.unlocked ? tier.ring : colors.borderSubtle,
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
                  backgroundColor: isDark ? tier.darkBgTint : tier.bgTint,
                  borderColor: progress.unlocked ? tier.ring : colors.border,
                  transform: [{ scale: emblemScale }],
                },
              ]}
            >
              <BadgeEmblem id={badge.id} difficulty={badge.difficulty} unlocked={progress.unlocked} size={114} />
            </Animated.View>

            <View style={styles.pillRow}>
              <View style={[styles.tierPill, { backgroundColor: isDark ? tier.darkBgTint : tier.bgTint }]}>
                <Text style={[styles.tierText, { color: progress.unlocked ? tier.primary : colors.textMuted }]}>
                  {pick(tier.label, lang)}
                </Text>
              </View>
              <View
                style={[
                  styles.statusPill,
                  {
                    backgroundColor: progress.unlocked
                      ? (isDark ? '#14291A' : '#E7F9EC')
                      : colors.surfaceSubtle,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    { color: progress.unlocked ? (isDark ? palette.lime : '#15803D') : colors.textMuted },
                  ]}
                >
                  {progress.unlocked ? t('badgeUnlocked') : t('badgeLocked')}
                </Text>
              </View>
            </View>

            <Text style={[styles.title, { color: colors.text }]}>{pick(badge.title, lang)}</Text>
            <Text style={[styles.tagline, { color: colors.textMuted }]}>{pick(badge.tagline, lang)}</Text>

            <View style={[styles.guideBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle }]}>
              <Text style={[styles.guideHeading, { color: colors.text }]}>{t('howToEarn')}</Text>
              <Text style={[styles.guideBody, { color: colors.textMuted }]}>{pick(badge.howToEarn, lang)}</Text>
              <View style={styles.progressMeta}>
                <Text style={[styles.progressLabel, { color: colors.textMuted }]}>{t('progressLabel')}</Text>
                <Text style={[styles.progressNum, { color: colors.text }]}>
                  {progress.current} / {progress.target}
                </Text>
              </View>
              <View style={[styles.track, { backgroundColor: colors.border }]}>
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
    borderWidth: 1.5,
    alignItems: 'center',
    gap: 12,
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
    width: 146,
    height: 146,
    borderRadius: 73,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
  },
  tierPill: {
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tierText: {
    fontSize: 12,
    fontWeight: '700',
  },
  statusPill: {
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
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
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    gap: 8,
    marginTop: 4,
  },
  guideHeading: {
    fontSize: 13,
    fontWeight: '700',
  },
  guideBody: {
    fontSize: 13,
    lineHeight: 19,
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

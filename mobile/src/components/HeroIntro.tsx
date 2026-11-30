import { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { Icon } from './Icon';
import { useT } from '../i18n';
import { useTheme } from '../theme';

type Props = {
  onStart: () => void;
};

/** Animated introductory Bento card before "Plan your trip", matching the brand's lime/lavender/blue palette. */
export function HeroIntro({ onStart }: Props) {
  const { t } = useT();
  const { colors, palette, shadow, isDark } = useTheme();

  const [introAnim] = useState(() => new Animated.Value(0));
  const [floatAnim] = useState(() => new Animated.Value(0));
  const [barAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(introAnim, {
      toValue: 1,
      duration: 620,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    Animated.timing(barAnim, {
      toValue: 1,
      duration: 850,
      delay: 220,
      easing: Easing.out(Easing.back(1.2)),
      useNativeDriver: true,
    }).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: 1, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [introAnim, floatAnim, barAnim]);

  const cardSlide = {
    opacity: introAnim,
    transform: [
      {
        translateY: introAnim.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }),
      },
    ],
  };

  const orbFloat = {
    transform: [
      {
        translateY: floatAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }),
      },
      {
        scale: floatAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] }),
      },
    ],
  };

  return (
    <Animated.View
      style={[
        styles.wrap,
        shadow.card,
        {
          backgroundColor: colors.surface,
          borderWidth: isDark ? 1 : 0,
          borderColor: colors.borderSubtle,
        },
        cardSlide,
      ]}
    >
      {/* Subtle circular orbs in top-right matching the "What ZeroShock does" cards */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.orbLarge,
          { backgroundColor: isDark ? 'rgba(55, 96, 249, 0.14)' : 'rgba(218, 217, 251, 0.55)' },
          orbFloat,
        ]}
      />
      <Animated.View
        pointerEvents="none"
        style={[
          styles.orbSmall,
          { backgroundColor: isDark ? 'rgba(218, 217, 251, 0.10)' : 'rgba(55, 96, 249, 0.10)' },
          orbFloat,
        ]}
      />

      <View style={styles.headlineWrap}>
        <Text style={[styles.headline, { color: colors.text }]}>{t('heroLine1')}</Text>
        <Text style={[styles.headline, { color: colors.text }]}>{t('heroLine2')}</Text>
        <Text style={[styles.headline, { color: palette.royalBlue }]}>{t('heroLine3')}</Text>
      </View>

      <Text style={[styles.subtitle, { color: colors.textMuted }]}>
        {t('homeIntroA')}{t('homeIntroC')}
      </Text>

      <View style={styles.miniGrid}>
        {/* Left: full-height 30+ countries & cities card */}
        <Pressable
          accessibilityRole="button"
          onPress={onStart}
          style={({ pressed }) => [
            styles.leftCard,
            {
              backgroundColor: isDark ? '#111116' : colors.surfaceSubtle,
              borderColor: colors.borderSubtle,
            },
            pressed && { opacity: 0.85 },
          ]}
        >
          <View style={[styles.gaugeRing, { borderColor: palette.royalBlue }]}>
            <Text style={[styles.metricLg, { color: colors.text }]}>
              30<Text style={[styles.metricSub, { color: palette.royalBlue }]}>+</Text>
            </Text>
            <Text style={[styles.metricCaption, { color: colors.textMuted }]}>{t('heroStatCountries')}</Text>
          </View>
          <Text style={[styles.noteText, { color: isDark ? '#FFFFFF' : colors.text }]}>
            {t('heroPillNote')}
          </Text>
        </Pressable>

        {/* Right: 1.6k+ card stacked over the CTA button, matching left card height */}
        <View style={styles.rightCol}>
          <Pressable
            accessibilityRole="button"
            onPress={onStart}
            style={({ pressed }) => [
              styles.rightTopCard,
              {
                backgroundColor: isDark ? '#111116' : colors.surfaceSubtle,
                borderColor: colors.borderSubtle,
              },
              pressed && { opacity: 0.85 },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.metricLg, { color: colors.text }]}>
                1.6k<Text style={[styles.metricSub, { color: palette.royalBlue }]}>+</Text>
              </Text>
              <Text style={[styles.metricCaption, { color: colors.textMuted }]}>{t('heroStatSpots')}</Text>
            </View>
            <View style={styles.barsRow}>
              {[0.44, 0.72, 1].map((h, i) => (
                <Animated.View
                  key={i}
                  style={[
                    styles.bar,
                    {
                      height: Math.round(32 * h),
                      backgroundColor: i === 2 ? palette.royalBlue : isDark ? 'rgba(218,217,251,0.28)' : palette.lavender,
                      transform: [{ scaleY: barAnim }],
                    },
                  ]}
                />
              ))}
            </View>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={onStart}
            style={({ pressed }) => [
              styles.cta,
              { backgroundColor: isDark ? palette.lime : '#17161B', opacity: pressed ? 0.88 : 1 },
            ]}
          >
            <Text style={[styles.ctaText, { color: isDark ? '#17161B' : '#FFFFFF' }]} numberOfLines={1}>
              {t('heroStartBtn')}
            </Text>
            <View style={[styles.ctaCircle, { backgroundColor: isDark ? '#17161B' : palette.lime }]}>
              <Icon name="arrowRight" size={14} color={isDark ? palette.lime : '#17161B'} strokeWidth={2.2} />
            </View>
          </Pressable>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 22,
    padding: 18,
    gap: 14,
    overflow: 'hidden',
    position: 'relative',
  },
  orbLarge: {
    position: 'absolute',
    right: -30,
    top: -42,
    width: 148,
    height: 148,
    borderRadius: 74,
  },
  orbSmall: {
    position: 'absolute',
    right: 68,
    top: -28,
    width: 82,
    height: 82,
    borderRadius: 41,
  },
  headlineWrap: {
    gap: 0,
  },
  headline: {
    fontSize: 25,
    lineHeight: 30,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
  },
  miniGrid: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
  },
  leftCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 142,
  },
  gaugeRing: {
    borderLeftWidth: 3,
    paddingLeft: 10,
    gap: 2,
  },
  metricLg: {
    fontSize: 23,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  metricSub: {
    fontSize: 17,
    fontWeight: '700',
  },
  metricCaption: {
    fontSize: 11.5,
    lineHeight: 15,
  },
  noteText: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
  },
  rightCol: {
    flex: 1,
    gap: 10,
  },
  rightTopCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 5,
    height: 34,
  },
  bar: {
    width: 10,
    borderRadius: 4,
  },
  cta: {
    height: 44,
    borderRadius: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 14,
    paddingRight: 6,
    gap: 6,
  },
  ctaText: {
    fontSize: 12.5,
    fontWeight: '700',
    flex: 1,
  },
  ctaCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

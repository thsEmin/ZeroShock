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
        Animated.timing(floatAnim, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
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
        translateY: floatAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -5] }),
      },
      {
        scale: floatAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] }),
      },
    ],
  };

  const pillPulse = {
    transform: [
      {
        scale: floatAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }),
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
      <View style={styles.topRow}>
        <View style={{ flex: 1 }}>
          <View style={styles.headlineLine}>
            <Text style={[styles.headline, { color: colors.text }]}>{t('heroLine1')}</Text>
            <Animated.View style={[styles.limeDot, { backgroundColor: palette.lime }, pillPulse]}>
              <Icon name="globe" size={14} color="#17161B" strokeWidth={2.1} />
            </Animated.View>
            <Animated.View style={[styles.limeDot, { backgroundColor: palette.lime }, pillPulse]}>
              <Icon name="compass" size={14} color="#17161B" strokeWidth={2.1} />
            </Animated.View>
          </View>
          <Text style={[styles.headline, { color: colors.text }]}>{t('heroLine2')}</Text>
          <Text style={[styles.headline, { color: palette.royalBlue }]}>{t('heroLine3')}</Text>
        </View>

        <Animated.View
          style={[
            styles.emblemWrap,
            { backgroundColor: isDark ? 'rgba(218, 217, 251, 0.14)' : palette.lavender },
            orbFloat,
          ]}
          pointerEvents="none"
        >
          <View style={[styles.emblemArcTop, { backgroundColor: isDark ? palette.lavender : '#FFFFFF' }]} />
          <View style={[styles.emblemArcBot, { backgroundColor: palette.royalBlue }]} />
        </Animated.View>
      </View>

      <Text style={[styles.subtitle, { color: colors.textMuted }]}>
        {t('homeIntroA')}
        <Text style={{ fontWeight: '700', color: colors.text }}>{t('homeIntroB')}</Text>
        {t('homeIntroC')}
      </Text>

      <View style={styles.miniGrid}>
        <Pressable
          accessibilityRole="button"
          onPress={onStart}
          style={({ pressed }) => [
            styles.miniCard,
            {
              flex: 1.15,
              backgroundColor: isDark ? '#111116' : colors.surfaceSubtle,
              borderColor: colors.borderSubtle,
            },
            pressed && { opacity: 0.85 },
          ]}
        >
          <View style={styles.miniHeader}>
            <Icon name="sparkle" size={13} color={palette.royalBlue} strokeWidth={2} />
            <Text style={[styles.miniLabel, { color: colors.textMuted }]} numberOfLines={1}>ZeroShock</Text>
          </View>
          <View style={styles.gaugeWrap}>
            <View style={[styles.gaugeRing, { borderColor: isDark ? 'rgba(218,217,251,0.16)' : '#E5E7F0' }]}>
              <Text style={[styles.metricLg, { color: colors.text }]}>30<Text style={styles.metricSub}>+</Text></Text>
              <Text style={[styles.metricCaption, { color: colors.textMuted }]}>{t('heroStatCountries')}</Text>
            </View>
          </View>
          <View style={[styles.miniLimeBadge, { backgroundColor: isDark ? 'rgba(210, 252, 89, 0.14)' : '#EFF9CE' }]}>
            <View style={[styles.miniLimeDot, { backgroundColor: palette.lime }]} />
            <Text style={[styles.miniBadgeText, { color: isDark ? palette.lime : '#17161B' }]} numberOfLines={1}>
              {t('heroPillNote')}
            </Text>
          </View>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={onStart}
          style={({ pressed }) => [
            styles.miniCard,
            {
              flex: 0.85,
              backgroundColor: isDark ? '#111116' : colors.surfaceSubtle,
              borderColor: colors.borderSubtle,
            },
            pressed && { opacity: 0.85 },
          ]}
        >
          <Text style={[styles.metricLg, { color: colors.text }]}>1.6k<Text style={[styles.metricSub, { color: palette.royalBlue }]}>+</Text></Text>
          <Text style={[styles.metricCaption, { color: colors.textMuted }]}>{t('heroStatSpots')}</Text>
          <View style={styles.barsRow}>
            {[0.44, 0.72, 1].map((h, i) => (
              <Animated.View
                key={i}
                style={[
                  styles.bar,
                  {
                    height: Math.round(36 * h),
                    backgroundColor: i === 2 ? palette.royalBlue : isDark ? 'rgba(218,217,251,0.28)' : palette.lavender,
                    transform: [{ scaleY: barAnim }],
                  },
                ]}
              />
            ))}
          </View>
        </Pressable>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={onStart}
        style={({ pressed }) => [
          styles.cta,
          { backgroundColor: isDark ? palette.lime : '#17161B', opacity: pressed ? 0.88 : 1 },
        ]}
      >
        <Text style={[styles.ctaText, { color: isDark ? '#17161B' : '#FFFFFF' }]}>{t('heroStartBtn')}</Text>
        <View style={[styles.ctaCircle, { backgroundColor: isDark ? '#17161B' : palette.lime }]}>
          <Icon name="arrowRight" size={15} color={isDark ? palette.lime : '#17161B'} strokeWidth={2.2} />
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 22,
    padding: 18,
    gap: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headlineLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  headline: {
    fontSize: 25,
    lineHeight: 30,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  limeDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emblemWrap: {
    width: 64,
    height: 64,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  emblemArcTop: {
    width: 34,
    height: 16,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    marginBottom: 4,
  },
  emblemArcBot: {
    width: 34,
    height: 16,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
  },
  miniGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  miniCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    justifyContent: 'space-between',
    gap: 8,
    minHeight: 118,
  },
  miniHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  miniLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  gaugeWrap: {
    alignItems: 'flex-start',
  },
  gaugeRing: {
    borderLeftWidth: 3,
    paddingLeft: 9,
  },
  metricLg: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  metricSub: {
    fontSize: 16,
    fontWeight: '700',
  },
  metricCaption: {
    fontSize: 11.5,
    lineHeight: 15,
  },
  miniLimeBadge: {
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  miniLimeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  miniBadgeText: {
    fontSize: 10.5,
    fontWeight: '600',
    flex: 1,
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    gap: 6,
    marginTop: 4,
    height: 38,
  },
  bar: {
    width: 14,
    borderRadius: 5,
  },
  cta: {
    height: 50,
    borderRadius: 25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    position: 'relative',
  },
  ctaText: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  ctaCircle: {
    position: 'absolute',
    right: 8,
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

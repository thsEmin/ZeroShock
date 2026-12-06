import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';
import { GuideBotLogo } from './GuideBotLogo';

const HALF_CYCLE_MS = 700;

/**
 * The AI guide's logo bobbing up and down above a soft shadow while a page loads.
 * The web version (LoadingLogo.web.tsx) does the same in CSS, so it already moves before the app's code has loaded.
 */
export function LoadingLogo({ size }: { size: number }) {
  const { isDark } = useTheme();
  const [t] = useState(() => new Animated.Value(0));
  const [still, setStill] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void AccessibilityInfo.isReduceMotionEnabled().then((on) => {
      if (!cancelled) setStill(on);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (still) return;
    const ease = Easing.inOut(Easing.sin);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(t, { toValue: 1, duration: HALF_CYCLE_MS, easing: ease, useNativeDriver: true }),
        Animated.timing(t, { toValue: 0, duration: HALF_CYCLE_MS, easing: ease, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [t, still]);

  const lift = size * 0.1;
  return (
    <View style={styles.wrap}>
      <Animated.View style={{ transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, -lift] }) }] }}>
        <GuideBotLogo size={size} />
      </Animated.View>
      <Animated.View
        style={[
          styles.shadow,
          {
            width: size * 0.42,
            height: Math.max(4, size * 0.07),
            backgroundColor: isDark ? '#FFFFFF' : '#17161B',
            opacity: t.interpolate({ inputRange: [0, 1], outputRange: [0.2, 0.08] }),
            transform: [{ scaleX: t.interpolate({ inputRange: [0, 1], outputRange: [1, 0.7] }) }],
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 6 },
  shadow: { borderRadius: 999 },
});

import { Image } from 'expo-image';
import { useTheme } from '../theme';

const LIGHT = require('../../assets/guide-bot.png');
const DARK = require('../../assets/guide-bot-dark.png');

/** The AI guide's logo: a smiling pin with a lime arrow, in a light or dark version to match the theme. */
export function GuideBotLogo({ size }: { size: number }) {
  const { isDark } = useTheme();
  return (
    <Image
      source={isDark ? DARK : LIGHT}
      style={{ width: size, height: size }}
      contentFit="contain"
      accessible={false}
    />
  );
}

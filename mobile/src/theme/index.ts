// ZeroShock brand tokens with light and dark modes.
// Components use `useTheme()` so theme changes (System / Light / Dark) update live.
import { useColorScheme } from 'react-native';
import { useAppStore, type ThemeMode } from '../state/useAppStore';

export type { ThemeMode };

export const lightPalette = {
  midnightNavy: '#000000', // ink in light mode, dark fills
  oceanTeal: '#89CFF0', // baby blue accent
  warmCoral: '#F2683C', // warnings / attention
  softCloud: '#FFFFFF',
  pureWhite: '#FFFFFF',
  border: '#E0E0E0',
  slate: '#5E5E5E',
  tealTint: '#EDF7FD',
  tealTintBorder: '#B9E1F6',
  coralTint: '#FFF1EC',
  coralTintBorder: '#FBC7B4',
  pricePillBg: '#F2F2F2',
  pricePillText: '#000000',
  tealStrong: '#1B6A94', // deep blue for text and icons on light
  accentFill: '#89CFF0', // baby blue fills; pair with onAccent
  onAccent: '#000000', // text and icons on baby blue
  coralStrong: '#C2410C',
  navMuted: '#8C8C8C',
  navActive: '#89CFF0',
  navySoft: '#D9D9D9',
  track: '#E0E0E0',
};

export const darkPalette: typeof lightPalette = {
  midnightNavy: '#F5F7FA', // crisp light ink in dark mode
  oceanTeal: '#89CFF0', // baby blue accent
  warmCoral: '#F2683C',
  softCloud: '#0B0D10', // screen canvas
  pureWhite: '#14181F', // elevated card surface
  border: '#272E3A',
  slate: '#9CA6B5',
  tealTint: '#112736',
  tealTintBorder: '#1E4661',
  coralTint: '#2D1612',
  coralTintBorder: '#5E2A20',
  pricePillBg: '#202733',
  pricePillText: '#F5F7FA',
  tealStrong: '#89CFF0', // baby blue reaches >9:1 on dark surfaces
  accentFill: '#89CFF0',
  onAccent: '#000000',
  coralStrong: '#FF8A65',
  navMuted: '#7B8594',
  navActive: '#89CFF0',
  navySoft: '#333C4A',
  track: '#2A3240',
};

export const lightColors = {
  background: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceSubtle: '#F2F2F2',
  border: '#E0E0E0',
  borderSubtle: '#F1F5F9',
  text: '#000000',
  textMuted: '#5E5E5E',
  brand: '#89CFF0',
  brandFill: '#89CFF0',
  link: '#1B6A94',
  action: '#000000',
  actionFill: '#000000',
  onFill: '#FFFFFF',
  navBar: '#FFFFFF',
  navActive: '#000000',
  navInactive: '#8C8C8C',
  segmentBg: '#F2F2F2',
  segmentActive: '#000000',
  segmentActiveText: '#FFFFFF',
  segmentActiveSub: '#D9D9D9',
  mapBg: '#EEF2F5',
  mapOverlay: 'rgba(255,255,255,0.94)',
  handle: '#CBD5E1',
  summaryBg: '#000000',
  summaryText: '#FFFFFF',
  summaryMuted: '#D9D9D9',
  solidDangerBg: '#C2410C',
  userBubbleBg: '#000000',
  userBubbleText: '#FFFFFF',
  offlineBg: '#FFEDD5',
  offlineText: '#9A3412',
  offlineIcon: '#000000',
};

export const darkColors: typeof lightColors = {
  background: '#0B0D10',
  surface: '#14181F',
  surfaceSubtle: '#1C222B',
  border: '#272E3A',
  borderSubtle: '#1E242E',
  text: '#F5F7FA',
  textMuted: '#9CA6B5',
  brand: '#89CFF0',
  brandFill: '#89CFF0',
  link: '#89CFF0',
  action: '#F5F7FA',
  actionFill: '#F5F7FA',
  onFill: '#0B0D10',
  navBar: '#101318',
  navActive: '#89CFF0',
  navInactive: '#7B8594',
  segmentBg: '#1C222B',
  segmentActive: '#F5F7FA',
  segmentActiveText: '#0B0D10',
  segmentActiveSub: '#4B5563',
  mapBg: '#11161D',
  mapOverlay: 'rgba(20,24,31,0.92)',
  handle: '#475569',
  summaryBg: '#14181F',
  summaryText: '#F5F7FA',
  summaryMuted: '#9CA6B5',
  solidDangerBg: '#DC4C22',
  userBubbleBg: '#1E3A52',
  userBubbleText: '#F5F7FA',
  offlineBg: '#3B210B',
  offlineText: '#FDBA74',
  offlineIcon: '#FDBA74',
};

// Backwards-compatible default exports (light)
export const palette = lightPalette;
export const colors = lightColors;

/** Route map groups: 1 = must-see (stands out), 2 = recommended, 3 = more to explore. */
export const tierColors = { 1: '#D6201F', 2: lightPalette.tealStrong, 3: lightPalette.slate } as const;
export const darkTierColors = { 1: '#F87171', 2: darkPalette.tealStrong, 3: darkPalette.slate } as const;

export const radius = { sm: 8, md: 12, lg: 12, xl: 16, pill: 999 } as const;

export const shadow = {
  card: {
    shadowColor: '#000000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
} as const;

export const darkShadow = {
  card: {
    shadowColor: '#000000',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
} as const;

export const font = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  heavy: '800',
} as const;

/** One font file per weight; family names match the keys passed to useFonts in the root layout. */
export const fontFamily = {
  regular: 'DMSans_400Regular',
  medium: 'DMSans_500Medium',
  semibold: 'DMSans_600SemiBold',
  bold: 'DMSans_700Bold',
  heavy: 'DMSans_800ExtraBold',
} as const;

export function fontFamilyFor(weight?: string | number): string {
  const w = Number(weight === 'bold' ? 700 : weight === 'normal' || weight == null ? 400 : weight) || 400;
  if (w >= 800) return fontFamily.heavy;
  if (w >= 700) return fontFamily.bold;
  if (w >= 600) return fontFamily.semibold;
  if (w >= 500) return fontFamily.medium;
  return fontFamily.regular;
}

/** Reactive theme hook resolving `system` / `light` / `dark` against the OS preference. */
export function useTheme() {
  const mode = useAppStore((s) => s.themeMode);
  const system = useColorScheme();
  const isDark = mode === 'dark' || (mode === 'system' && system === 'dark');
  return {
    mode,
    isDark,
    palette: isDark ? darkPalette : lightPalette,
    colors: isDark ? darkColors : lightColors,
    tierColors: isDark ? darkTierColors : tierColors,
    shadow: isDark ? darkShadow : shadow,
    radius,
    font,
    fontFamily,
  };
}

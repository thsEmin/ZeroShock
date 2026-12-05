// ZeroShock brand tokens with light and dark modes.
// Components use `useTheme()` so theme changes (System / Light / Dark) update live.
import { useColorScheme } from 'react-native';
import { useAppStore, type BannerColor, type ThemeMode } from '../state/useAppStore';

export type { ThemeMode };

/** Profile banner palette: keeps royal blue (`ocean`) alongside vibrant travel-inspired accents. */
export const BANNER_THEMES: { id: BannerColor; light: string; dark: string }[] = [
  { id: 'ocean', light: '#3760F9', dark: '#3760F9' },
  { id: 'slate', light: '#06B6D4', dark: '#0891B2' },
  { id: 'indigo', light: '#7C3AED', dark: '#6D28D9' },
  { id: 'sage', light: '#10B981', dark: '#059669' },
  { id: 'terracotta', light: '#F97316', dark: '#EA580C' },
  { id: 'charcoal', light: '#EC4899', dark: '#DB2777' },
];

export const BANNER_HEX: Record<BannerColor, { light: string; dark: string }> = Object.fromEntries(
  BANNER_THEMES.map((b) => [b.id, { light: b.light, dark: b.dark }])
) as Record<BannerColor, { light: string; dark: string }>;

export const lightPalette = {
  royalBlue: '#3760F9',
  charcoal: '#17161B',
  lime: '#D2FC59',
  lavender: '#DAD9FB',
  lavenderSoft: '#EFEFFD',
  lavenderInk: '#17161B',
  midnightNavy: '#17161B',
  oceanTeal: '#3760F9',
  warmCoral: '#EF5A3C',
  softCloud: '#F6F7FC',
  pureWhite: '#FFFFFF',
  border: '#E5E7F4',
  slate: '#65697A',
  tealTint: '#DAD9FB',
  tealTintBorder: '#C5C3F7',
  coralTint: '#FEECE8',
  coralTintBorder: '#F7C2B6',
  pricePillBg: '#EFEFFD',
  pricePillText: '#17161B',
  tealStrong: '#3760F9',
  accentFill: '#D2FC59',
  onAccent: '#17161B',
  coralStrong: '#C83B22',
  navMuted: '#8B8FA3',
  navActive: '#3760F9',
  navySoft: '#E3E5F3',
  track: '#E5E7F4',
};

export const darkPalette: typeof lightPalette = {
  royalBlue: '#3760F9',
  charcoal: '#FFFFFF',
  lime: '#D2FC59',
  lavender: '#171630',
  lavenderSoft: '#101016',
  lavenderInk: '#E3E2FF',
  midnightNavy: '#FFFFFF',
  oceanTeal: '#3760F9',
  warmCoral: '#FF7052',
  softCloud: '#000000',
  pureWhite: '#0A0A0D',
  border: '#1F1F29',
  slate: '#9A9EB2',
  tealTint: '#171630',
  tealTintBorder: '#2D2B59',
  coralTint: '#24110F',
  coralTintBorder: '#4D231E',
  pricePillBg: '#121218',
  pricePillText: '#FFFFFF',
  tealStrong: '#D2FC59',
  accentFill: '#D2FC59',
  onAccent: '#17161B',
  coralStrong: '#FF856B',
  navMuted: '#75798E',
  navActive: '#D2FC59',
  navySoft: '#1E1E28',
  track: '#1A1A23',
};

export const lightColors = {
  background: '#F6F7FC',
  surface: '#FFFFFF',
  surfaceSubtle: '#EFEFFD',
  border: '#E5E7F4',
  borderSubtle: '#ECEEF9',
  text: '#17161B',
  textMuted: '#65697A',
  brand: '#3760F9',
  brandFill: '#3760F9',
  link: '#3760F9',
  action: '#17161B',
  actionFill: '#17161B',
  onFill: '#FFFFFF',
  navBar: '#FFFFFF',
  navActive: '#3760F9',
  navInactive: '#8B8FA3',
  segmentBg: '#EFEFFD',
  segmentActive: '#3760F9',
  segmentActiveText: '#FFFFFF',
  segmentActiveSub: '#DAD9FB',
  mapBg: '#EEF0FA',
  mapOverlay: 'rgba(255,255,255,0.95)',
  handle: '#CECEF2',
  summaryBg: '#3760F9',
  summaryText: '#FFFFFF',
  summaryMuted: '#DAD9FB',
  solidDangerBg: '#C83B22',
  userBubbleBg: '#3760F9',
  userBubbleText: '#FFFFFF',
  offlineBg: '#FEF0E6',
  offlineText: '#9A3412',
  offlineIcon: '#17161B',
};

export const darkColors: typeof lightColors = {
  background: '#000000',
  surface: '#0A0A0D',
  surfaceSubtle: '#121218',
  border: '#20202A',
  borderSubtle: '#181820',
  text: '#FFFFFF',
  textMuted: '#989CB0',
  brand: '#3760F9',
  brandFill: '#3760F9',
  link: '#D2FC59',
  action: '#FFFFFF',
  actionFill: '#D2FC59',
  onFill: '#17161B',
  navBar: '#040406',
  navActive: '#D2FC59',
  navInactive: '#75798E',
  segmentBg: '#0E0E13',
  segmentActive: '#3760F9',
  segmentActiveText: '#FFFFFF',
  segmentActiveSub: '#DAD9FB',
  mapBg: '#040406',
  mapOverlay: 'rgba(10,10,13,0.94)',
  handle: '#2B2B38',
  summaryBg: '#3760F9',
  summaryText: '#FFFFFF',
  summaryMuted: '#DAD9FB',
  solidDangerBg: '#DC4C22',
  userBubbleBg: '#3760F9',
  userBubbleText: '#FFFFFF',
  offlineBg: '#2B1607',
  offlineText: '#FDBA74',
  offlineIcon: '#FDBA74',
};

// Backwards-compatible default exports (light)
export const palette = lightPalette;
export const colors = lightColors;

/** Route map groups: 1 = must-see (stands out), 2 = recommended, 3 = more to explore. */
export const tierColors = { 1: '#D6201F', 2: lightPalette.royalBlue, 3: lightPalette.slate } as const;
export const darkTierColors = { 1: '#F87171', 2: darkPalette.royalBlue, 3: darkPalette.slate } as const;

export const radius = { sm: 10, md: 14, lg: 20, xl: 22, pill: 999 } as const;

export const shadow = {
  card: {
    shadowColor: '#17161B',
    shadowOpacity: 0.045,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
} as const;

export const darkShadow = {
  card: {
    shadowColor: '#000000',
    shadowOpacity: 0.38,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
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
  regular: 'Montserrat_400Regular',
  medium: 'Montserrat_500Medium',
  semibold: 'Montserrat_600SemiBold',
  bold: 'Montserrat_700Bold',
  heavy: 'Montserrat_800ExtraBold',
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

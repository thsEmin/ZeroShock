// ZeroShock brand tokens. Components import from here — never hard-code hex values.
// Look & feel follows a clean travel-site style: white canvas, black ink,
// baby blue accent, black pill buttons, rounded cards.
// Key names are kept from the original palette so screens don't need to change;
// the values are what define the look.

export const palette = {
  midnightNavy: '#000000', // ink: headings, body text, dark fills
  oceanTeal: '#89CFF0', // baby blue accent (toggles, outlines, decorative shapes; too light for text or icons on white)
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
  // contrast helpers — reach 4.5:1 with white / on white
  tealStrong: '#1B6A94', // deep blue for text and icons on white
  accentFill: '#89CFF0', // baby blue fills; pair with onAccent
  onAccent: '#000000', // text and icons on baby blue
  coralStrong: '#C2410C',
  navMuted: '#8C8C8C',
  navActive: '#89CFF0', // baby blue, for use on dark backgrounds
  navySoft: '#D9D9D9',
  track: '#E0E0E0',
} as const;

export const colors = {
  background: palette.softCloud,
  surface: palette.pureWhite,
  border: palette.border,
  text: palette.midnightNavy,
  textMuted: palette.slate,
  brand: palette.oceanTeal,
  brandFill: palette.accentFill,
  link: palette.tealStrong,
  action: palette.midnightNavy,
  actionFill: palette.midnightNavy, // primary buttons are black pills
  onFill: palette.pureWhite,
  navBar: palette.pureWhite,
  navActive: palette.midnightNavy,
  navInactive: palette.navMuted,
} as const;

/** Route map groups: 1 = must-see (stands out), 2 = recommended, 3 = more to explore. All reach 4.5:1 with white. */
export const tierColors = { 1: '#D6201F', 2: palette.tealStrong, 3: palette.slate } as const;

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

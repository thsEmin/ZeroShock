// ZeroShock brand tokens. Components import from here — never hard-code hex values.

export const palette = {
  midnightNavy: '#0F2537',
  oceanTeal: '#0D9488',
  warmCoral: '#F97316',
  softCloud: '#F8FAFC',
  pureWhite: '#FFFFFF',
  border: '#E2E8F0',
  slate: '#64748B',
  tealTint: '#F0FDFA',
  tealTintBorder: '#99F6E4',
  coralTint: '#FFF7ED',
  coralTintBorder: '#FED7AA',
  pricePillBg: '#CCFBF1',
  pricePillText: '#115E59',
  // contrast helpers — same hue families, reach 4.5:1 with white / on white
  tealStrong: '#0F766E',
  coralStrong: '#C2410C',
  navMuted: '#94A3B8',
  navActive: '#2DD4BF',
  navySoft: '#CBD5E1',
  track: '#E2E8F0',
} as const;

export const colors = {
  background: palette.softCloud,
  surface: palette.pureWhite,
  border: palette.border,
  text: palette.midnightNavy,
  textMuted: palette.slate,
  brand: palette.oceanTeal,
  brandFill: palette.tealStrong,
  link: palette.tealStrong,
  action: palette.warmCoral,
  actionFill: palette.coralStrong,
  onFill: palette.pureWhite,
  navBar: palette.midnightNavy,
  navActive: palette.navActive,
  navInactive: palette.navMuted,
  severity: {
    high: { bg: palette.warmCoral, text: palette.midnightNavy },
    medium: { bg: '#FFEDD5', text: '#9A3412' },
    low: { bg: '#F1F5F9', text: '#475569' },
  },
} as const;

export const radius = { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 } as const;

export const shadow = {
  card: {
    shadowColor: palette.midnightNavy,
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
} as const;

export const font = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  heavy: '800',
} as const;

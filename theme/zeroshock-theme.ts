// ZeroShock — central brand theme tokens (React Native / Expo).
// Every screen imports colors from here; no hex values inside components.

export const palette = {
  midnightNavy: '#0F2537', // anchor: titles, body text, bottom nav bar
  oceanTeal: '#0D9488',    // brand core: active tabs/toggles, route lines, AI assistant
  warmCoral: '#F97316',    // action: primary CTAs, alert badges, cultural warnings
  softCloud: '#F8FAFC',    // screen background
  pureWhite: '#FFFFFF',    // card surface
  border: '#E2E8F0',       // 1px card borders
  slate: '#64748B',        // muted / secondary text

  // tints
  tealTint: '#F0FDFA',     // cultural similarities surface
  coralTint: '#FFF7ED',    // cultural differences / taboos surface
  pricePillBg: '#CCFBF1',  // universal price pill background
  pricePillText: '#115E59',// universal price pill text (bold)

  // contrast helpers (same hue families, reach 4.5:1)
  tealText: '#0F766E',     // teal links / labels on light backgrounds
  coralText: '#C2410C',    // coral labels on light backgrounds
  tealStrong: '#0F766E',   // fill behind white text (≈5.5:1)
  coralStrong: '#C2410C',  // fill behind white text (≈5.2:1)
  navTextMuted: '#94A3B8', // inactive tab label on navy
  navTextActive: '#2DD4BF',// active tab label on navy
} as const;

export const theme = {
  color: {
    background: palette.softCloud,
    surface: palette.pureWhite,
    border: palette.border,
    textPrimary: palette.midnightNavy,
    textSecondary: palette.slate,
    brand: palette.oceanTeal,
    action: palette.warmCoral,         // icons, borders, accents
    actionFill: palette.coralStrong,   // CTA buttons with white text
    onAction: palette.pureWhite,
    brandFill: palette.tealStrong,     // active toggles / buttons with white text
    link: palette.tealText,

    navBar: palette.midnightNavy,
    navActive: palette.navTextActive,
    navActiveIndicator: palette.oceanTeal,
    navInactive: palette.navTextMuted,

    toggleActiveBg: palette.tealStrong,
    toggleActiveText: palette.pureWhite,

    similarity: { accent: palette.oceanTeal, surface: palette.tealTint },
    difference: { accent: palette.warmCoral, surface: palette.coralTint, text: palette.coralText },

    severity: {
      high: { bg: palette.warmCoral, text: palette.midnightNavy },
      medium: { bg: '#FFEDD5', text: '#9A3412' },
      low: { bg: '#F1F5F9', text: '#475569' },
    },

    pricePill: { bg: palette.pricePillBg, text: palette.pricePillText },

    chat: {
      userBubble: palette.midnightNavy,
      userText: palette.pureWhite,
      aiBubble: palette.pureWhite,
      aiBorder: palette.oceanTeal,
    },

    route: {
      line: palette.oceanTeal,
      stop: palette.oceanTeal,
      nextStop: palette.warmCoral,
    },

    eventDateBadge: { bg: palette.coralStrong, text: palette.pureWhite },
    featuredTag: { bg: palette.warmCoral, text: palette.midnightNavy },
  },
  radius: { card: 16, pill: 999, button: 14 },
  shadow: {
    card: {
      shadowColor: palette.midnightNavy,
      shadowOpacity: 0.06,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 2 },
      elevation: 1,
    },
  },
} as const;

export type Theme = typeof theme;

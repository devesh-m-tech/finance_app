/**
 * Apple-Grade Typography System (SF Pro Hierarchy)
 * Strict optical tracking, tabular figures for currency, and Apple HIG scale.
 */

export const typography = {
  fontFamily: {
    sans: '"Poppins", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, system-ui, sans-serif',
    heading: '"Poppins", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, system-ui, sans-serif',
    tamil: '"Noto Sans Tamil", system-ui, -apple-system, sans-serif',
    mono: 'SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
    tabular: '"Poppins", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, system-ui, sans-serif',
  },

  fontSize: {
    micro: 11,
    caption: 12,     // Apple Caption: 12px
    footnote: 13,    // Apple Footnote: 13px
    subhead: 15,     // Apple Subhead: 15px
    callout: 16,     // Apple Callout: 16px
    headline: 17,    // Apple Headline: 17px
    body: 17,        // Apple Body: 17px
    title2: 22,      // Apple Title 2: 22px
    title1: 28,      // Apple Title 1: 28px
    largeTitle: 34,  // Apple Large Title: 34px
    heroBalance: 46, // Apple Hero Balance: 44-52px

    // Backwards compatibility aliases
    xs: 12,
    sm: 13,
    base: 15,
    md: 17,
    lg: 20,
    xl: 24,
    '2xl': 28,
    '3xl': 34,
    '4xl': 46,
  },

  lineHeight: {
    caption: 16,
    footnote: 18,
    subhead: 20,
    callout: 21,
    headline: 22,
    body: 22,
    title2: 28,
    title1: 34,
    largeTitle: 41,
    heroBalance: 52,

    // Aliases
    micro: 14,
    xs: 16,
    sm: 18,
    base: 22,
    md: 22,
    lg: 26,
    xl: 30,
    '2xl': 34,
    '3xl': 41,
    '4xl': 52,
  },

  letterSpacing: {
    heroBalance: -1.4, // -0.03em
    largeTitle: -0.7,  // -0.02em
    title1: -0.6,      // -0.02em
    title2: -0.3,      // -0.015em
    headline: -0.2,    // -0.01em
    body: 0,
    callout: 0,
    subhead: 0,
    footnote: 0,
    caption: 0.1,      // +0.01em

    // Aliases
    tighter: -0.8,
    tight: -0.4,
    normal: 0,
    wide: 0.5,
    wider: 1.0,
    widest: 1.5,
  },

  fontWeight: {
    regular: '400' as const,
    normal: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
    heavy: '800' as const,
    extrabold: '800' as const,
  },

  // Apple HIG Style Presets
  heroBalance: {
    fontSize: 46,
    lineHeight: 52,
    fontWeight: '700' as const,
    letterSpacing: -1.4,
    fontVariant: ['tabular-nums'] as const,
  },
  largeTitle: {
    fontSize: 34,
    lineHeight: 41,
    fontWeight: '700' as const,
    letterSpacing: -0.7,
  },
  title1: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700' as const,
    letterSpacing: -0.6,
  },
  title2: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '600' as const,
    letterSpacing: -0.3,
  },
  headline: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600' as const,
    letterSpacing: -0.2,
  },
  body: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '400' as const,
    letterSpacing: 0,
  },
  callout: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '400' as const,
    letterSpacing: 0,
  },
  subhead: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '500' as const,
    letterSpacing: 0,
  },
  footnote: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '400' as const,
    letterSpacing: 0,
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500' as const,
    letterSpacing: 0.1,
  },

  // Backwards compatibility corporate aliases
  corporateHero: {
    fontSize: 44,
    lineHeight: 50,
    fontWeight: '700' as const,
    letterSpacing: -1.2,
    fontVariant: ['tabular-nums'] as const,
  },
  corporateTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700' as const,
    letterSpacing: -0.3,
  },
  corporateHeading: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '600' as const,
    letterSpacing: -0.2,
  },
  corporateCardTitle: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600' as const,
    letterSpacing: -0.1,
  },
  corporateSectionHeader: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600' as const,
    letterSpacing: 0.6,
    textTransform: 'uppercase' as const,
  },
  corporateBody: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '400' as const,
    letterSpacing: 0,
  },
  corporateBodyMedium: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '500' as const,
    letterSpacing: 0,
  },
  corporateCaption: {
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '500' as const,
    letterSpacing: 0.1,
  },
  corporateMicro: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '600' as const,
    letterSpacing: 0.4,
  },
  corporateCurrency: {
    fontWeight: '700' as const,
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums'] as const,
  },
  pageTitle: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700' as const,
    letterSpacing: -0.6,
  },
  sectionTitle: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '600' as const,
    letterSpacing: -0.3,
  },
  cardTitle: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600' as const,
    letterSpacing: -0.1,
  },
  bodySmall: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '400' as const,
  },
  label: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '500' as const,
  },
  figure: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '700' as const,
    letterSpacing: -0.8,
  },
  h1: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '700' as const,
    letterSpacing: -0.6,
  },
  h2: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700' as const,
    letterSpacing: -0.4,
  },
  h3: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '600' as const,
    letterSpacing: -0.2,
  },
  h4: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600' as const,
    letterSpacing: -0.1,
  },
} as const;

/**
 * Format integer paise into Indian Rupee string (e.g. 12500000 -> ₹1,25,000.00).
 * Display layer ONLY: backend stores pure integer paise.
 */
export function formatPaiseToRupees(
  paise: number | null | undefined,
  includeDecimals = true
): string {
  if (paise === null || paise === undefined || isNaN(paise)) return '₹0';
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: includeDecimals ? 2 : 0,
    maximumFractionDigits: includeDecimals ? 2 : 0,
  }).format(rupees);
}

/**
 * Parses user rupee input into integer paise for backend submission.
 */
export function parseRupeesToPaise(input: string | number): number {
  if (typeof input === 'number') return Math.round(input * 100);
  const clean = input.replace(/[^0-9.-]/g, '');
  const parsed = parseFloat(clean);
  if (isNaN(parsed)) return 0;
  return Math.round(parsed * 100);
}

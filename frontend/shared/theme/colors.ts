/**
 * Apple-Grade Fintech Design System - Master Color Palette
 * Designed to Apple Human Interface Guidelines & Apple Wallet / Apple Card standard.
 * Full Light + True OLED Dark with WCAG AA & AAA compliance.
 */

export interface ThemeColors {
  // Base surfaces
  bg: string;
  bgSecondary: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  surface2: string;
  charcoal: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  textDisabled: string;
  separator: string;
  border: string;
  borderStrong: string;

  // Premium Gold Accents
  primary: string;
  primaryDeep: string;
  primarySoft: string;
  primaryHover: string;
  primaryActive: string;
  primaryBorder: string;
  onPrimary: string;
  primaryText: string;

  // Gold tokens
  goldPremium: string;
  goldBright: string;
  goldDeep: string;
  goldBorder: string;
  goldSoft: string;

  // Semantics
  success: string;
  successSoft: string;
  error: string;
  errorSoft: string;
  warning: string;
  warningSoft: string;
  info: string;
  infoSoft: string;
  premium: string;
  premiumSoft: string;

  // Gradients
  gradMidnight: string[];
  gradAurora: string[];
  gradEmerald: string[];
  gradSunset: string[];
  gradMidnightCss: string;
  gradAuroraCss: string;
  gradEmeraldCss: string;
  gradSunsetCss: string;

  // Materials / Glass
  glassBg: string;
  glassBorder: string;

  // Highlights & Specialized Card Accents
  focusRing: string;
  goldCardBg: string;
  goldCardBorder: string;
  silverCardBg: string;
  silverCardBorder: string;

  // Backwards compatibility aliases
  textPrimary: string;
  textMuted: string;
  textOnPrimary: string;
  background: string;
  primaryDark: string;
  primaryLight: string;
  primarySoftest: string;
  divider: string;
  danger: string;
  dangerSoft: string;
  successLight: string;
  warningLight: string;
  dangerLight: string;
  infoLight: string;
  neutral: string;
  neutralLight: string;
  neutralSoft: string;
  neutralText: string;

  errorBg: string;
  errorText: string;
  errorBorder: string;
  successBg: string;
  successText: string;
  successBorder: string;
  warningBg: string;
  warningText: string;
  warningBorder: string;
  infoBg: string;
  infoText: string;
  infoBorder: string;
}

export const lightColors: ThemeColors = {
  // Premium Fintech Palette (Light) - Warm Ivory & Pure White with Gold Accents
  bg: '#FAF8F2',               // Warm Ivory
  bgSecondary: '#F4F4F2',      // Soft Grey
  surface: '#FFFFFF',          // Pure White sheets
  surfaceElevated: '#FFFFFF',
  surfaceMuted: '#F4F4F2',     // Soft Grey
  surface2: '#FAF8F2',
  charcoal: '#1A1A1A',         // Rich Charcoal text
  text: '#1A1A1A',
  textSecondary: '#666666',    // Secondary text
  textTertiary: '#8E8E93',     // Tertiary text & captions
  textDisabled: '#BDBDBD',
  separator: 'rgba(212, 175, 55, 0.15)', // Hairline Gold Separator
  border: 'rgba(212, 175, 55, 0.20)',    // Subtle Gold Hairline
  borderStrong: 'rgba(166, 124, 36, 0.35)',

  // Primary: Premium Gold
  primary: '#D4AF37',          // Premium Gold (#D4AF37)
  primaryDeep: '#A67C24',      // Deep Gold (#A67C24)
  primarySoft: 'rgba(212, 175, 55, 0.12)',
  primaryHover: '#F5C542',     // Bright Gold (#F5C542)
  primaryActive: '#A67C24',
  primaryBorder: 'rgba(212, 175, 55, 0.30)',
  onPrimary: '#080808',        // Contrast on Gold
  primaryText: '#A67C24',      // Deep Gold for legible text on light surfaces

  // Gold Palette tokens
  goldPremium: '#D4AF37',
  goldBright: '#F5C542',
  goldDeep: '#A67C24',
  goldBorder: 'rgba(212, 175, 55, 0.35)',
  goldSoft: 'rgba(212, 175, 55, 0.10)',

  // Financial Semantics
  success: '#15803D',
  successSoft: 'rgba(21, 128, 61, 0.08)',
  error: '#C62828',
  errorSoft: 'rgba(198, 40, 40, 0.08)',
  danger: '#C62828',
  dangerSoft: 'rgba(198, 40, 40, 0.08)',
  warning: '#B45309',
  warningSoft: 'rgba(180, 83, 9, 0.08)',
  info: '#A67C24',
  infoSoft: 'rgba(212, 175, 55, 0.12)',
  premium: '#D4AF37',
  premiumSoft: 'rgba(212, 175, 55, 0.12)',

  // Cards & Materials
  gradMidnight: ['#1B1B1B', '#242424', '#111111'],
  gradAurora: ['#D4AF37', '#F5C542', '#A67C24'],
  gradEmerald: ['#15803D', '#22C55E'],
  gradSunset: ['#A67C24', '#D4AF37'],
  gradMidnightCss: 'linear-gradient(145deg, #1B1B1B 0%, #242424 55%, #111111 100%)',
  gradAuroraCss: 'linear-gradient(145deg, #D4AF37 0%, #F5C542 60%, #A67C24 100%)',
  gradEmeraldCss: 'linear-gradient(145deg, #15803D 0%, #22C55E 100%)',
  gradSunsetCss: 'linear-gradient(145deg, #A67C24 0%, #D4AF37 100%)',

  glassBg: 'rgba(255, 255, 255, 0.85)',
  glassBorder: 'rgba(212, 175, 55, 0.25)',

  focusRing: '0 0 0 3px rgba(212, 175, 55, 0.35)',
  goldCardBg: '#FFFFFF',
  goldCardBorder: 'rgba(212, 175, 55, 0.35)',
  silverCardBg: '#FFFFFF',
  silverCardBorder: 'rgba(212, 175, 55, 0.18)',

  // Compatibility aliases
  textPrimary: '#1A1A1A',
  textMuted: '#666666',
  textOnPrimary: '#080808',
  background: '#FAF8F2',
  primaryDark: '#A67C24',
  primaryLight: 'rgba(212, 175, 55, 0.12)',
  primarySoftest: 'rgba(212, 175, 55, 0.05)',
  divider: 'rgba(212, 175, 55, 0.15)',
  dangerLight: 'rgba(198, 40, 40, 0.08)',
  successLight: 'rgba(21, 128, 61, 0.08)',
  warningLight: 'rgba(180, 83, 9, 0.08)',
  infoLight: 'rgba(212, 175, 55, 0.10)',
  neutral: '#666666',
  neutralLight: '#F4F4F2',
  neutralSoft: 'rgba(120, 120, 128, 0.10)',
  neutralText: '#1A1A1A',

  errorBg: 'rgba(198, 40, 40, 0.08)',
  errorText: '#C62828',
  errorBorder: 'rgba(198, 40, 40, 0.25)',
  successBg: 'rgba(21, 128, 61, 0.08)',
  successText: '#15803D',
  successBorder: 'rgba(21, 128, 61, 0.25)',
  warningBg: 'rgba(180, 83, 9, 0.08)',
  warningText: '#B45309',
  warningBorder: 'rgba(180, 83, 9, 0.25)',
  infoBg: 'rgba(212, 175, 55, 0.10)',
  infoText: '#A67C24',
  infoBorder: 'rgba(212, 175, 55, 0.25)',
};

export const darkColors: ThemeColors = {
  // Premium Fintech Palette (Dark) - Deep Black & Charcoal with Metallic Gold Accents
  bg: '#080808',               // Deep Black (#080808)
  bgSecondary: '#111111',      // Charcoal (#111111)
  surface: '#1B1B1B',          // Dark Surface (#1B1B1B)
  surfaceElevated: '#242424',  // Elevated Card (#242424)
  surfaceMuted: '#141414',
  surface2: '#202020',
  charcoal: '#F5F5F7',         // Crisp Off-White text
  text: '#F5F5F7',
  textSecondary: '#A3A3A3',    // Muted light grey text
  textTertiary: '#737373',
  textDisabled: '#525252',
  separator: 'rgba(212, 175, 55, 0.20)', // Subtle Gold separator
  border: 'rgba(212, 175, 55, 0.20)',    // Subtle Gold Hairline
  borderStrong: 'rgba(212, 175, 55, 0.40)',

  // Primary: Premium Gold
  primary: '#D4AF37',          // Premium Gold (#D4AF37)
  primaryDeep: '#A67C24',
  primarySoft: 'rgba(212, 175, 55, 0.16)',
  primaryHover: '#F5C542',     // Bright Gold (#F5C542)
  primaryActive: '#A67C24',
  primaryBorder: 'rgba(212, 175, 55, 0.35)',
  onPrimary: '#080808',
  primaryText: '#F5C542',      // Bright Gold for dark mode readability

  goldPremium: '#D4AF37',
  goldBright: '#F5C542',
  goldDeep: '#A67C24',
  goldBorder: 'rgba(212, 175, 55, 0.35)',
  goldSoft: 'rgba(212, 175, 55, 0.14)',

  // Semantics
  success: '#4ADE80',
  successSoft: 'rgba(74, 222, 128, 0.14)',
  error: '#F5F5F7',
  errorSoft: 'rgba(255, 107, 107, 0.14)',
  danger: '#FF6B6B',
  dangerSoft: 'rgba(255, 107, 107, 0.14)',
  warning: '#FBBF24',
  warningSoft: 'rgba(251, 191, 36, 0.14)',
  info: '#F5C542',
  infoSoft: 'rgba(212, 175, 55, 0.16)',
  premium: '#D4AF37',
  premiumSoft: 'rgba(212, 175, 55, 0.16)',

  gradMidnight: ['#080808', '#1B1B1B', '#111111'],
  gradAurora: ['#D4AF37', '#F5C542'],
  gradEmerald: ['#15803D', '#4ADE80'],
  gradSunset: ['#A67C24', '#F5C542'],
  gradMidnightCss: 'linear-gradient(145deg, #080808 0%, #1B1B1B 55%, #111111 100%)',
  gradAuroraCss: 'linear-gradient(145deg, #D4AF37 0%, #F5C542 100%)',
  gradEmeraldCss: 'linear-gradient(145deg, #15803D 0%, #4ADE80 100%)',
  gradSunsetCss: 'linear-gradient(145deg, #A67C24 0%, #F5C542 100%)',

  glassBg: 'rgba(27, 27, 27, 0.85)',
  glassBorder: 'rgba(212, 175, 55, 0.20)',

  focusRing: '0 0 0 3px rgba(212, 175, 55, 0.45)',
  goldCardBg: '#1B1B1B',
  goldCardBorder: 'rgba(212, 175, 55, 0.40)',
  silverCardBg: '#1B1B1B',
  silverCardBorder: 'rgba(212, 175, 55, 0.25)',

  textPrimary: '#F5F5F7',
  textMuted: '#A3A3A3',
  textOnPrimary: '#080808',
  background: '#080808',
  primaryDark: '#A67C24',
  primaryLight: 'rgba(212, 175, 55, 0.16)',
  primarySoftest: 'rgba(212, 175, 55, 0.08)',
  divider: 'rgba(212, 175, 55, 0.20)',
  dangerLight: 'rgba(255, 107, 107, 0.14)',
  successLight: 'rgba(74, 222, 128, 0.14)',
  warningLight: 'rgba(251, 191, 36, 0.14)',
  infoLight: 'rgba(212, 175, 55, 0.14)',
  neutral: '#A3A3A3',
  neutralLight: '#111111',
  neutralSoft: 'rgba(255, 255, 255, 0.08)',
  neutralText: '#F5F5F7',

  errorBg: 'rgba(255, 107, 107, 0.14)',
  errorText: '#FF6B6B',
  errorBorder: 'rgba(255, 107, 107, 0.35)',
  successBg: 'rgba(74, 222, 128, 0.14)',
  successText: '#4ADE80',
  successBorder: 'rgba(74, 222, 128, 0.35)',
  warningBg: 'rgba(251, 191, 36, 0.14)',
  warningText: '#FBBF24',
  warningBorder: 'rgba(251, 191, 36, 0.35)',
  infoBg: 'rgba(212, 175, 55, 0.14)',
  infoText: '#F5C542',
  infoBorder: 'rgba(212, 175, 55, 0.35)',
};

export const colors = {
  ...lightColors,
  dark: darkColors,
} as const;

export function getTheme(mode: 'light' | 'dark'): ThemeColors {
  return mode === 'dark' ? darkColors : lightColors;
}

export function getCibilScoreColor(score: number, isDark = false): {
  color: string;
  bg: string;
  textColor: string;
  label: string;
} {
  const current = isDark ? darkColors : lightColors;
  if (score >= 750) {
    return {
      color: current.success,
      bg: current.successSoft,
      textColor: isDark ? '#30D158' : '#248A3D',
      label: 'Excellent',
    };
  }
  if (score >= 650) {
    return {
      color: current.warning,
      bg: current.warningSoft,
      textColor: isDark ? '#FF9F0A' : '#C97700',
      label: 'Good / Moderate',
    };
  }
  return {
    color: current.error,
    bg: current.errorSoft,
    textColor: isDark ? '#FF453A' : '#D70015',
    label: 'Needs Attention',
  };
}

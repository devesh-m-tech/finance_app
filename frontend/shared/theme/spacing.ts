/**
 * Apple-Grade Spatial System & Elevation
 * 8pt spatial grid with continuous squircle radii and layered ambient shadows.
 */

export const spacing = {
  0: 0,
  1: 4,    // Micro spacing
  2: 8,    // Compact element gap
  3: 12,   // Small gap
  4: 16,   // Standard margin / padding
  5: 20,   // Mobile screen edge padding / card inner padding
  6: 24,   // Card inner padding / section gap
  8: 32,   // Large section gap / tablet padding
  10: 40,  // Desktop padding
  12: 48,  // Major section divide
  14: 56,  // List row height standard
  16: 64,  // Apple Wallet card height / bottom nav
  20: 80,
  24: 96,
} as const;

export const radii = {
  none: 0,
  xs: 6,
  sm: 10,      // Tags, compact badges
  md: 14,      // Secondary buttons, inputs (Apple: 14)
  lg: 16,      // Primary buttons (Apple: 14-16)
  xl: 20,      // Small modals
  '2xl': 24,   // Apple-grade Cards (Apple Wallet / Apple Card standard: 24)
  '3xl': 28,   // Apple bottom sheet modal
  card: 24,    // Apple Wallet card radius
  sheet: 28,   // Top sheet radius (Apple standard: 28)
  pill: 999,   // Pills, status chips (Apple: 999)
  full: 9999,
  circle: 9999,
} as const;

export const radius = radii;

export const controls = {
  hSm: 36,     // Compact pill / button
  hMd: 44,     // Minimum touch target (Apple HIG: 44x44)
  hLg: 52,     // Full primary Apple CTA (Apple: 50-52)
  tapTargetMin: 44,
} as const;

export const shadows = {
  sm: '0 1px 2px rgba(0, 0, 0, 0.04), 0 1px 1px rgba(0, 0, 0, 0.03)',
  base: '0 2px 6px rgba(0, 0, 0, 0.05), 0 1px 2px rgba(0, 0, 0, 0.03)',
  md: '0 4px 12px rgba(0, 0, 0, 0.06), 0 2px 4px rgba(0, 0, 0, 0.04)',
  lg: '0 16px 40px rgba(0, 0, 0, 0.10), 0 4px 12px rgba(0, 0, 0, 0.05)',
  xl: '0 24px 60px rgba(0, 0, 0, 0.14), 0 8px 24px rgba(0, 0, 0, 0.08)',
  card: '0 4px 20px rgba(0, 0, 0, 0.06), 0 1px 3px rgba(0, 0, 0, 0.03)',
  sheet: '0 -8px 32px rgba(0, 0, 0, 0.12)',
} as const;

export * from './colors';
export * from './typography';
export * from './spacing';

import { colors } from './colors';
import { typography } from './typography';
import { spacing, radii, radius, shadows, controls } from './spacing';

export const theme = {
  colors,
  typography,
  spacing,
  radii,
  radius,
  shadows,
  controls,
} as const;

export type Theme = typeof theme;

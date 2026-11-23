/**
 * Apple-Grade Motion Physics & Easing System
 * Native iOS spring curves, ease-out-expo timing, and 60fps gesture feedback.
 */

export const motionTokens = {
  duration: {
    instant: 0,
    micro: 140,       // Press feedback, toggle flip, micro scale
    fast: 180,        // Dropdowns, pill switches, icon state
    base: 280,        // Standard card entrance, sheet snap
    slow: 420,        // Page transitions, modal presentation
    hero: 600,        // Count-up numbers, celebratory burst
    celebrationMax: 1500,
  },
  easing: {
    // Apple ease-out-expo: cubic-bezier(0.22, 1, 0.36, 1)
    appleEaseOut: [0.22, 1, 0.36, 1] as [number, number, number, number],
    standard: [0.22, 1, 0.36, 1] as [number, number, number, number],
    emphasized: [0.05, 0.7, 0.1, 1.0] as [number, number, number, number],
    decelerate: [0.0, 0.0, 0.2, 1.0] as [number, number, number, number],
    accelerate: [0.3, 0.0, 1.0, 1.0] as [number, number, number, number],
  },
  spring: {
    // Apple fluid touch response (stiffness 300, damping 30)
    appleTouch: {
      damping: 30,
      mass: 0.8,
      stiffness: 300,
    },
    gentle: {
      damping: 24,
      mass: 1,
      stiffness: 140,
    },
    snappy: {
      damping: 28,
      mass: 0.8,
      stiffness: 280,
    },
    bouncy: {
      damping: 14,
      mass: 0.9,
      stiffness: 200,
    },
  },
  stagger: {
    itemDelayMs: 40,
    maxStaggerItems: 12,
  },
} as const;

export type MotionDuration = keyof typeof motionTokens.duration;
export type MotionSpring = keyof typeof motionTokens.spring;

export function getStaggerDelay(index: number): number {
  const cappedIndex = Math.min(index, motionTokens.stagger.maxStaggerItems);
  return cappedIndex * motionTokens.stagger.itemDelayMs;
}

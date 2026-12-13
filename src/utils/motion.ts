import type { Transition, Variants } from 'motion/react';

// Smooth exponential ease-out curve for crisp, responsive UI settling
export const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const SPRING_SNAPPY: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 30,
  mass: 0.8,
};

export const SPRING_BOUNCY: Transition = {
  type: 'spring',
  stiffness: 500,
  damping: 22,
};

export const MODAL_BACKDROP_VARIANTS: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.18, ease: 'easeOut' },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.15, ease: 'easeIn' },
  },
};

export const MODAL_PANEL_VARIANTS: Variants = {
  hidden: { opacity: 0, scale: 0.95, y: 14 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.24, ease: EASE_OUT_EXPO },
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: 10,
    transition: { duration: 0.16, ease: 'easeIn' },
  },
};

export const COLLAPSE_VARIANTS: Variants = {
  hidden: { opacity: 0, height: 0, overflow: 'hidden' },
  visible: {
    opacity: 1,
    height: 'auto',
    overflow: 'hidden',
    transition: {
      height: { duration: 0.24, ease: EASE_OUT_EXPO },
      opacity: { duration: 0.18, delay: 0.04 },
    },
  },
  exit: {
    opacity: 0,
    height: 0,
    overflow: 'hidden',
    transition: {
      height: { duration: 0.2, ease: EASE_OUT_EXPO },
      opacity: { duration: 0.12 },
    },
  },
};

export const BANNER_VARIANTS: Variants = {
  hidden: { opacity: 0, y: -8, scale: 0.985 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.2, ease: EASE_OUT_EXPO },
  },
  exit: {
    opacity: 0,
    y: -6,
    scale: 0.985,
    transition: { duration: 0.14, ease: 'easeIn' },
  },
};

export const ERROR_SHAKE_VARIANTS: Variants = {
  hidden: { opacity: 0, y: -6, scale: 0.98 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    x: [0, -6, 6, -4, 4, 0],
    transition: {
      opacity: { duration: 0.18 },
      y: { duration: 0.18 },
      x: { duration: 0.36, ease: 'easeInOut' },
    },
  },
  exit: {
    opacity: 0,
    y: -4,
    transition: { duration: 0.14 },
  },
};

export const VIEW_TRANSITION_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.24, ease: EASE_OUT_EXPO },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: { duration: 0.15, ease: 'easeIn' },
  },
};

export const CARD_ITEM_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 10, scale: 0.985 },
  visible: (index: number = 0) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.22,
      ease: EASE_OUT_EXPO,
      delay: Math.min(index * 0.03, 0.24),
    },
  }),
  exit: {
    opacity: 0,
    scale: 0.96,
    y: -6,
    transition: { duration: 0.16, ease: 'easeIn' },
  },
};

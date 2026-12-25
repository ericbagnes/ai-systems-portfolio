/**
 * Design tokens for The Hustle Plan. See DESIGN.md at the app root for the full
 * design system (color roles, named rules, motion/component guidance) — this file
 * is the implementation of that document, not an independent source of truth.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#1C1917',
    background: '#FCFAF8',
    backgroundElement: '#F1ECE6',
    backgroundSelected: '#E7DFD6',
    textSecondary: '#726A5E',
  },
  dark: {
    text: '#F5F1EC',
    background: '#171412',
    backgroundElement: '#231F1B',
    backgroundSelected: '#2C2620',
    textSecondary: '#B3A99B',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;

/**
 * Ignition Orange — the one accent this app owns. Marks exactly one thing per screen:
 * the primary action, or the single best option (The One Accent Rule, DESIGN.md).
 */
export const Accent = '#F0631C';
export const AccentText = '#ffffff';

/**
 * Success Green — reserved exclusively for completion/progress states (roadmap
 * checkmarks, roadmap progress fill). Never used as a second brand accent
 * (The Completion Is Green Rule, DESIGN.md).
 */
export const Success = '#2F9E44';
export const SuccessSoft = { light: '#E6F4EA', dark: '#173B22' } as const;

/**
 * Ignition Gradient — the tonal ramp of the accent, previously used only for the
 * splash-screen icon background. Reused sparingly as an atmospheric wash (welcome
 * hero, result reveal, Best Match card) — never as a second brand hue, still reads
 * as "the accent," just given more presence (The One Accent Rule still applies).
 */
export const AccentGradient = { start: '#FF8A4C', end: '#D8500F' } as const;

/**
 * React Native's gradient-background style key is `experimental_backgroundImage` on
 * iOS/Android but plain `backgroundImage` on web (react-native-web never reads the
 * experimental_ key) — set both so the same CSS gradient string renders everywhere.
 */
export function gradientImage(css: string) {
  return { experimental_backgroundImage: css, backgroundImage: css } as { experimental_backgroundImage: string };
}

/**
 * Category Colors — one hue per hustle category (`hustles.category`), used only for
 * category identification (pills on the result and roadmap screens). This is a
 * distinct semantic role from the accent: identity/wayfinding, not action or
 * completion, so it doesn't compete with Ignition Orange or Success Green
 * (The One Accent Rule governs action; this governs "which kind of hustle is this").
 *
 * `accent` is themed (not a single shared hex) because the same mid-tone hue can't
 * clear 4.5:1 contrast against both a near-white and a near-black soft background —
 * light-mode text is the darker/richer end of the hue, dark-mode text is the
 * lighter/brighter end, verified per-pair, same pattern the neutral tokens use.
 */
export const CategoryColors: Record<string, { accent: { light: string; dark: string }; soft: { light: string; dark: string } }> = {
  service: { accent: { light: '#2165DE', dark: '#6493E8' }, soft: { light: '#E8EFFC', dark: '#1A2C4A' } },
  content: { accent: { light: '#AD3D9C', dark: '#CB6CBC' }, soft: { light: '#F7EAF3', dark: '#3A1E33' } },
  ecommerce: { accent: { light: '#167961', dark: '#23C29C' }, soft: { light: '#E1F5EE', dark: '#12332A' } },
  local: { accent: { light: '#975E17', dark: '#D58520' }, soft: { light: '#FBEFDC', dark: '#3D2C13' } },
  digital_product: { accent: { light: '#4C4FCC', dark: '#888ADD' }, soft: { light: '#ECEDFB', dark: '#24254A' } },
  gig: { accent: { light: '#BB3965', dark: '#D26B8D' }, soft: { light: '#FBE9EF', dark: '#3B1C26' } },
} as const;

/** Reserved for generated stats the user tracks/compares (The Data Face Rule, DESIGN.md). */
export const DataFontFamily = Platform.select({
  ios: 'ui-monospace',
  default: 'monospace',
});

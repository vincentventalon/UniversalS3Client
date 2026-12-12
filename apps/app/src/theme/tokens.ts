import { Platform, StyleSheet, TextStyle } from 'react-native';

/** 4-pt spacing scale. Use these keys, never raw numbers, for margins, paddings and gaps. */
export const space = {
  none: 0,
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
} as const;

/**
 * Corner radii. Apply with `...continuousCorners` (iOS squircle).
 * sm: small tiles and chips in rows · md: buttons, fields, search bar · lg: sections, cards, grid tiles
 * xl: sheets and dialogs · pill: badges, capsule chips.
 */
export const radius = {
  xs: 4,
  sm: 8,
  md: 10,
  lg: 12,
  xl: 16,
  pill: 999,
} as const;

/** iOS rounded "continuous" corners; ignored elsewhere. Spread into any style that has a borderRadius. */
export const continuousCorners: Pick<TextStyle, 'borderCurve'> =
  Platform.OS === 'ios' ? { borderCurve: 'continuous' } : {};

const monoFamily = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace',
});

/**
 * iOS text styles at the default Dynamic Type size. Font family is left to the
 * platform default (SF on Apple, system-ui on web). Font scaling stays enabled.
 */
export const typography = {
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: '700' },
  title1: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  title2: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  title3: { fontSize: 20, lineHeight: 25, fontWeight: '600' },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400' },
  callout: { fontSize: 16, lineHeight: 21, fontWeight: '400' },
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: '400' },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  caption1: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
  caption2: { fontSize: 11, lineHeight: 13, fontWeight: '400' },
} as const satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;

export const fontWeights = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} as const satisfies Record<string, TextStyle['fontWeight']>;

export type FontWeightName = keyof typeof fontWeights;

export const fonts = {
  mono: monoFamily as string,
} as const;

export const layout = {
  hairline: StyleSheet.hairlineWidth,
  /** Minimum interactive size (Apple HIG). */
  minTouchTarget: 44,
  rowMinHeight: 44,
  headerHeight: 44,
  /** Horizontal page gutter on compact widths (iPhone). */
  gutterCompact: 16,
  /** Horizontal page gutter from `wideBreakpoint` (iPad, Mac, landscape). */
  gutterWide: 20,
  /** Width at which sheets become centred cards and gutters widen. */
  wideBreakpoint: 700,
  /** Default max content width: lists, forms, details (readable). */
  maxReadableWidth: 720,
  /** Max width for grids and dense browsing on iPad / Mac. */
  maxWideWidth: 1180,
  sheetMaxWidth: 560,
  dialogWidth: 300,
  toastMaxWidth: 560,
  /** Leading icon tile in a Row. */
  rowIconSize: 30,
  /** File icon tile in a file Row. */
  fileIconSize: 36,
} as const;

export const motion = {
  fast: 150,
  normal: 250,
  slow: 320,
} as const;

/**
 * Removes the browser focus ring on web text inputs (our fields draw their own
 * focus state). RN's types don't allow outlineStyle 'none', hence the cast.
 */
export const webNoOutline: TextStyle =
  Platform.OS === 'web' ? ({ outlineStyle: 'none', outlineWidth: 0 } as unknown as TextStyle) : {};

/** Extra touch area for controls drawn smaller than 44pt. */
export function hitSlopFor(visualSize: number) {
  const pad = Math.max(0, Math.ceil((layout.minTouchTarget - visualSize) / 2));
  return { top: pad, bottom: pad, left: pad, right: pad };
}

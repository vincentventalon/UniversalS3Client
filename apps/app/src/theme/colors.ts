/**
 * Semantic colour tokens, light and dark.
 *
 * Every value here was checked for WCAG AA: text tokens reach 4.5:1 on every
 * background they are meant for (bgBase, bgGrouped, surface, elevated surface),
 * `textTertiary` and glyph tints reach 3:1 (non-text / large text only).
 * Screens must never hardcode a colour: read these through `useAppTheme().colors`.
 */

export type FileKind = 'folder' | 'image' | 'video' | 'audio' | 'document' | 'code' | 'archive' | 'other';

/** Named tints for brand-coded tiles (e.g. a storage provider's monogram on the home list). */
export type Hue = 'orange' | 'red' | 'pink' | 'purple' | 'indigo' | 'blue' | 'teal' | 'green' | 'gray';

export interface TintPair {
  /** Glyph / text colour. */
  fg: string;
  /** Soft background behind the glyph (translucent, adapts to the surface below). */
  bg: string;
}

export interface SyntaxColors {
  key: string;
  string: string;
  number: string;
  /** true / false / null and YAML keywords. */
  keyword: string;
  comment: string;
  punctuation: string;
}

export interface ColorTokens {
  // Backgrounds
  /** Plain screens: viewers, full-bleed lists (file browser in list/grid mode). */
  bgBase: string;
  /** Inset-grouped screens: home, settings, forms, object details. */
  bgGrouped: string;
  /** Sheets, dialogs, popovers. */
  bgElevated: string;
  /** Cells, cards, text fields sitting on a background. */
  surface: string;

  // Text
  textPrimary: string;
  textSecondary: string;
  /** Placeholders, disabled labels, chevrons. 3:1 only: never for content people must read. */
  textTertiary: string;

  // Lines
  /** Hairlines between rows. */
  separator: string;
  /** Text field outline at rest. */
  border: string;

  // Accent (the only brand colour)
  /** Accent for text, icons and links, on any background. */
  accent: string;
  /** Accent as a fill (primary button, selected badge). Pair with `onAccent`. */
  accentFill: string;
  /** Soft accent background (tinted button, selected chip). Pair with `accent` text. */
  accentTint: string;
  onAccent: string;

  // Status
  destructive: string;
  destructiveFill: string;
  destructiveTint: string;
  onDestructive: string;
  success: string;
  successTint: string;
  warning: string;
  warningTint: string;

  // Fills (state layers, translucent)
  /** Row / button pressed state. */
  fillPressed: string;
  /** Pointer hover (web, Mac). */
  fillHover: string;
  /** Selected row background (multi-select, current option). */
  fillSelected: string;
  /** Search bar, segmented control track, chips, skeletons. */
  fillSecondary: string;
  /** Disabled filled controls. */
  fillDisabled: string;

  /** Modal backdrop. */
  overlay: string;
  /** Selected segment of a SegmentedControl. */
  segmentThumb: string;
  /** Switch knob. */
  switchThumb: string;
  /** Skeleton placeholder blocks. */
  skeleton: string;
  /** Shadow colour, for the rare element allowed a shadow (segment thumb). */
  shadow: string;

  // Inverse (toasts)
  inverseSurface: string;
  inverseText: string;
  inverseTextSecondary: string;
  inverseAccent: string;
  inverseSuccess: string;
  inverseDestructive: string;

  /** Tints per file kind: glyph colour + soft tile background. */
  fileKind: Record<FileKind, TintPair>;
  /** Tints by hue: fg reaches 4.5:1 on its own bg over `surface`. For brand-coded tiles, never for status. */
  hues: Record<Hue, TintPair>;
  /** Syntax colours for the JSON / YAML / text viewers (AA on bgBase and surface). */
  syntax: SyntaxColors;
}

export const lightColors: ColorTokens = {
  bgBase: '#FFFFFF',
  bgGrouped: '#F2F2F7',
  bgElevated: '#FFFFFF',
  surface: '#FFFFFF',

  textPrimary: '#000000',
  textSecondary: '#636366',
  textTertiary: '#8A8A8E',

  separator: 'rgba(60,60,67,0.29)',
  border: 'rgba(60,60,67,0.30)',

  accent: '#0064D2',
  accentFill: '#0064D2',
  accentTint: 'rgba(0,100,210,0.10)',
  onAccent: '#FFFFFF',

  destructive: '#D70015',
  destructiveFill: '#D70015',
  destructiveTint: 'rgba(215,0,21,0.08)',
  onDestructive: '#FFFFFF',
  success: '#17702C',
  successTint: 'rgba(52,199,89,0.14)',
  warning: '#A14A00',
  warningTint: 'rgba(255,159,10,0.16)',

  fillPressed: 'rgba(120,120,128,0.24)',
  fillHover: 'rgba(120,120,128,0.08)',
  fillSelected: 'rgba(0,100,210,0.10)',
  fillSecondary: 'rgba(118,118,128,0.12)',
  fillDisabled: 'rgba(120,120,128,0.16)',

  overlay: 'rgba(0,0,0,0.35)',
  segmentThumb: '#FFFFFF',
  switchThumb: '#FFFFFF',
  skeleton: 'rgba(118,118,128,0.14)',
  shadow: '#000000',

  inverseSurface: '#1C1C1E',
  inverseText: '#FFFFFF',
  inverseTextSecondary: '#AEAEB2',
  inverseAccent: '#5EAEFF',
  inverseSuccess: '#30D158',
  inverseDestructive: '#FF6961',

  fileKind: {
    folder: { fg: '#1E7FD8', bg: 'rgba(30,127,216,0.14)' },
    image: { fg: '#C2255C', bg: 'rgba(194,37,92,0.12)' },
    video: { fg: '#7048E8', bg: 'rgba(112,72,232,0.12)' },
    audio: { fg: '#D9480F', bg: 'rgba(217,72,15,0.12)' },
    document: { fg: '#1971C2', bg: 'rgba(25,113,194,0.12)' },
    code: { fg: '#2B8A3E', bg: 'rgba(43,138,62,0.12)' },
    archive: { fg: '#9C6500', bg: 'rgba(156,101,0,0.13)' },
    other: { fg: '#6C6C70', bg: 'rgba(118,118,128,0.14)' },
  },
  hues: {
    orange: { fg: '#B54800', bg: 'rgba(181,72,0,0.12)' },
    red: { fg: '#C41E2A', bg: 'rgba(196,30,42,0.12)' },
    pink: { fg: '#C2255C', bg: 'rgba(194,37,92,0.12)' },
    purple: { fg: '#7048E8', bg: 'rgba(112,72,232,0.12)' },
    indigo: { fg: '#3B49DF', bg: 'rgba(59,73,223,0.12)' },
    blue: { fg: '#0064D2', bg: 'rgba(0,100,210,0.12)' },
    teal: { fg: '#0B7285', bg: 'rgba(11,114,133,0.12)' },
    green: { fg: '#24793A', bg: 'rgba(36,121,58,0.12)' },
    gray: { fg: '#636366', bg: 'rgba(99,99,102,0.12)' },
  },
  syntax: {
    key: '#0B5A8F',
    string: '#B3261E',
    number: '#1C00CF',
    keyword: '#9B2393',
    comment: '#5D6C79',
    punctuation: '#636366',
  },
};

export const darkColors: ColorTokens = {
  bgBase: '#000000',
  bgGrouped: '#000000',
  bgElevated: '#1C1C1E',
  surface: '#1C1C1E',

  textPrimary: '#FFFFFF',
  textSecondary: '#98989F',
  textTertiary: '#7C7C80',

  separator: 'rgba(84,84,88,0.65)',
  border: 'rgba(120,120,128,0.45)',

  accent: '#409CFF',
  accentFill: '#0A6CD6',
  accentTint: 'rgba(64,156,255,0.18)',
  onAccent: '#FFFFFF',

  destructive: '#FF6961',
  destructiveFill: '#D12A20',
  destructiveTint: 'rgba(255,105,97,0.18)',
  onDestructive: '#FFFFFF',
  success: '#30D158',
  successTint: 'rgba(48,209,88,0.18)',
  warning: '#FFB340',
  warningTint: 'rgba(255,159,10,0.20)',

  fillPressed: 'rgba(120,120,128,0.32)',
  fillHover: 'rgba(120,120,128,0.16)',
  fillSelected: 'rgba(64,156,255,0.15)',
  fillSecondary: 'rgba(118,118,128,0.24)',
  fillDisabled: 'rgba(120,120,128,0.24)',

  overlay: 'rgba(0,0,0,0.6)',
  segmentThumb: '#636366',
  switchThumb: '#FFFFFF',
  skeleton: 'rgba(118,118,128,0.26)',
  shadow: '#000000',

  inverseSurface: '#3A3A3C',
  inverseText: '#FFFFFF',
  inverseTextSecondary: '#C7C7CC',
  inverseAccent: '#7CC0FF',
  inverseSuccess: '#30D158',
  inverseDestructive: '#FF6961',

  fileKind: {
    folder: { fg: '#5AB0FF', bg: 'rgba(90,176,255,0.18)' },
    image: { fg: '#FF6B9A', bg: 'rgba(255,107,154,0.18)' },
    video: { fg: '#A992FF', bg: 'rgba(169,146,255,0.18)' },
    audio: { fg: '#FF9F5A', bg: 'rgba(255,159,90,0.18)' },
    document: { fg: '#74B9FF', bg: 'rgba(116,185,255,0.16)' },
    code: { fg: '#5FD37A', bg: 'rgba(95,211,122,0.16)' },
    archive: { fg: '#E8B04A', bg: 'rgba(232,176,74,0.18)' },
    other: { fg: '#AEAEB2', bg: 'rgba(118,118,128,0.24)' },
  },
  hues: {
    orange: { fg: '#FF9F5A', bg: 'rgba(255,159,90,0.18)' },
    red: { fg: '#FF6961', bg: 'rgba(255,105,97,0.18)' },
    pink: { fg: '#FF6B9A', bg: 'rgba(255,107,154,0.18)' },
    purple: { fg: '#A992FF', bg: 'rgba(169,146,255,0.18)' },
    indigo: { fg: '#8C9EFF', bg: 'rgba(140,158,255,0.18)' },
    blue: { fg: '#5AB0FF', bg: 'rgba(90,176,255,0.18)' },
    teal: { fg: '#4CC9D6', bg: 'rgba(76,201,214,0.18)' },
    green: { fg: '#5FD37A', bg: 'rgba(95,211,122,0.18)' },
    gray: { fg: '#AEAEB2', bg: 'rgba(174,174,178,0.18)' },
  },
  syntax: {
    key: '#5DD8FF',
    string: '#FF8170',
    number: '#D9C97C',
    keyword: '#FF7AB2',
    comment: '#8A99A6',
    punctuation: '#98989F',
  },
};

/**
 * Inside a sheet or dialog the "floor" is raised one level (iOS elevated
 * backgrounds). Only dark mode changes: light mode elevated colours equal base.
 */
export function elevate(colors: ColorTokens, isDark: boolean): ColorTokens {
  if (!isDark) return colors;
  return {
    ...colors,
    bgBase: '#1C1C1E',
    bgGrouped: '#1C1C1E',
    bgElevated: '#2C2C2E',
    surface: '#2C2C2E',
  };
}

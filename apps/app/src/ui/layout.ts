import { createContext, useContext } from 'react';
import { useWindowDimensions } from 'react-native';
import { layout } from '../theme';
import { useInsets } from './internal/insets';

export type ContentWidth = 'readable' | 'wide' | 'full';

export interface ScreenLayout {
  windowWidth: number;
  windowHeight: number;
  /** ≥ 700pt wide: iPad, Mac, large landscape phones. */
  isWide: boolean;
  /** Horizontal page padding (16 compact, 20 wide). */
  gutter: number;
  /** Max width of the centred content column (Infinity for 'full'). */
  maxWidth: number;
  /** Usable width inside the column, gutters already removed when the screen is padded. */
  contentWidth: number;
  /** Bottom space content must leave for the home indicator (0 when a Screen footer owns it). */
  bottomInset: number;
}

export function maxWidthFor(width: ContentWidth): number {
  if (width === 'wide') return layout.maxWideWidth;
  if (width === 'full') return Number.POSITIVE_INFINITY;
  return layout.maxReadableWidth;
}

export function computeLayout(
  windowWidth: number,
  windowHeight: number,
  insets: { left: number; right: number; bottom: number },
  width: ContentWidth,
  padded: boolean,
  hasFooter: boolean
): ScreenLayout {
  const isWide = windowWidth >= layout.wideBreakpoint;
  const gutter = isWide ? layout.gutterWide : layout.gutterCompact;
  const maxWidth = maxWidthFor(width);
  const available = Math.max(0, windowWidth - insets.left - insets.right);
  const column = Math.min(available, maxWidth);
  return {
    windowWidth,
    windowHeight,
    isWide,
    gutter,
    maxWidth,
    contentWidth: Math.max(0, column - (padded ? gutter * 2 : 0)),
    bottomInset: hasFooter ? 0 : insets.bottom,
  };
}

export const ScreenLayoutContext = createContext<ScreenLayout | null>(null);

/**
 * Layout of the enclosing Screen (or of the window when used outside one).
 * Use `contentWidth` to size grid tiles and `bottomInset` to pad FlatList content.
 */
export function useScreenLayout(): ScreenLayout {
  const ctx = useContext(ScreenLayoutContext);
  const { width, height } = useWindowDimensions();
  const insets = useInsets();
  return ctx ?? computeLayout(width, height, insets, 'readable', true, false);
}

/**
 * Columns for a grid that fills `contentWidth` with tiles at least `minItemWidth` wide.
 * Returns the exact tile width so rows are flush on both edges.
 */
export function getGridColumns(contentWidth: number, minItemWidth: number, gap: number, maxColumns = 8) {
  const columns = Math.max(1, Math.min(maxColumns, Math.floor((contentWidth + gap) / (minItemWidth + gap))));
  const itemWidth = Math.floor((contentWidth - gap * (columns - 1)) / columns);
  return { columns, itemWidth };
}

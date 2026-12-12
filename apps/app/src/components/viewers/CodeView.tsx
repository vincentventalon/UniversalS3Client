import React, { forwardRef, memo, useCallback, useImperativeHandle, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  LayoutChangeEvent,
  ListRenderItemInfo,
  Platform,
  ScrollView,
  StyleSheet,
  TextStyle,
  View,
} from 'react-native';
import { ColorTokens, space, Text, useAppTheme } from '../../ui';
import { useMonoMetrics } from './MonoMetrics';
import { groupMatchesByLine, Mark, mergeSegments, Segment, TextMatch, Token, wrapLine } from './textSearch';
import type { LineTokenizer } from './tokenize';

/** Without wrapping, lines longer than this are cut into several rows so one huge line can't freeze layout. */
export const CHUNK = 4000;

export interface DisplayRow {
  line: number;
  offset: number;
  text: string;
  first: boolean;
}

/**
 * One list row per visual line. With `cols` (wrap on), lines are soft-wrapped
 * to that many monospaced columns, so every row has the same height and any
 * match can be scrolled to exactly. Without (wrap off), long lines are chunked.
 */
export function buildDisplayRows(
  lines: string[],
  cols: number | null,
  chunk = CHUNK
): { rows: DisplayRow[]; firstRow: number[]; maxLen: number } {
  const rows: DisplayRow[] = [];
  const firstRow: number[] = new Array(lines.length);
  let maxLen = 0;
  for (let line = 0; line < lines.length; line++) {
    const text = lines[line];
    firstRow[line] = rows.length;
    if (cols !== null) {
      const starts = wrapLine(text, cols);
      for (let k = 0; k < starts.length; k++) {
        const end = k + 1 < starts.length ? starts[k + 1] : text.length;
        rows.push({ line, offset: starts[k], text: text.slice(starts[k], end), first: k === 0 });
      }
    } else if (text.length <= chunk) {
      rows.push({ line, offset: 0, text, first: true });
      if (text.length > maxLen) maxLen = text.length;
    } else {
      maxLen = chunk;
      for (let offset = 0; offset < text.length; offset += chunk) {
        rows.push({ line, offset, text: text.slice(offset, offset + chunk), first: offset === 0 });
      }
    }
  }
  return { rows, firstRow, maxLen };
}

/** Row showing column `column` of `line`. */
export function rowIndexFor(rows: DisplayRow[], firstRow: number[], line: number, column: number): number {
  let index = firstRow[line];
  while (index + 1 < rows.length && rows[index + 1].line === line && rows[index + 1].offset <= column) index++;
  return index;
}

export interface CodeViewHandle {
  /** Scrolls a 0-based line (and column) into view. */
  scrollToLine: (line: number, column?: number, animated?: boolean) => void;
}

export interface CodeViewProps {
  lines: string[];
  tokenizer?: LineTokenizer;
  wrap: boolean;
  lineNumbers: boolean;
  matches?: TextMatch[];
  currentMatch?: number;
  /** 0-based line to flag (parse error). */
  errorLine?: number;
  bottomInset?: number;
  testID?: string;
}

type LineMarks = Map<number, { start: number; end: number; index: number }[]>;

/**
 * Virtualised, monospaced text with optional line numbers, wrapping,
 * syntax colours and find highlights. Rows are visual lines of equal height.
 */
export const CodeView = forwardRef<CodeViewHandle, CodeViewProps>(function CodeView(
  { lines, tokenizer, wrap, lineNumbers, matches, currentMatch = -1, errorLine, bottomInset = 0, testID },
  ref
) {
  const theme = useAppTheme();
  const c = theme.colors;
  const [metrics, probe] = useMonoMetrics();
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const listRef = useRef<FlatList<DisplayRow>>(null);
  const hScrollRef = useRef<ScrollView>(null);

  const marksByLine: LineMarks = useMemo(() => groupMatchesByLine(matches ?? []), [matches]);

  const digits = String(Math.max(1, lines.length)).length;
  const gutterWidth = lineNumbers ? Math.ceil(digits * metrics.charWidth) + space.md + space.sm : 0;
  const leftPad = lineNumbers ? 0 : space.lg;
  // Columns that fit when wrapping (one column of slack against sub-pixel rounding).
  const cols =
    wrap && viewport.width > 0
      ? Math.max(12, Math.floor((viewport.width - gutterWidth - leftPad - space.lg) / metrics.charWidth) - 1)
      : null;
  const { rows, firstRow, maxLen } = useMemo(() => buildDisplayRows(lines, cols), [lines, cols]);
  const contentWidth = wrap
    ? viewport.width
    : Math.max(viewport.width, Math.ceil(gutterWidth + leftPad + (maxLen + 2) * metrics.charWidth + space.lg));
  const rowHeight = metrics.lineHeight;

  // Tokens are computed on the whole line (a string may span rows), then sliced per row.
  // Rebuilt whenever the rows or the tokenizer change (the keys are kept to make that explicit).
  const tokenCache = useMemo(
    () => ({
      forRows: rows,
      forTokenizer: tokenizer,
      lines: new Map<number, Token[]>(),
      rows: new Map<number, Token[]>(),
    }),
    [rows, tokenizer]
  );
  const rowTokens = useCallback(
    (index: number, row: DisplayRow): Token[] => {
      if (!tokenizer) return NO_TOKENS;
      const cached = tokenCache.rows.get(index);
      if (cached) return cached;
      let lineTokens = tokenCache.lines.get(row.line);
      if (!lineTokens) {
        lineTokens = tokenizer(lines[row.line]);
        tokenCache.lines.set(row.line, lineTokens);
      }
      const end = row.offset + row.text.length;
      const sliced = lineTokens
        .filter((t) => t.end > row.offset && t.start < end)
        .map((t) => ({
          start: Math.max(0, t.start - row.offset),
          end: Math.min(row.text.length, t.end - row.offset),
          kind: t.kind,
        }));
      tokenCache.rows.set(index, sliced);
      return sliced;
    },
    [tokenizer, tokenCache, lines]
  );

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setViewport((v) => (v.width === width && v.height === height ? v : { width, height }));
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      scrollToLine: (line, column = 0, animated = true) => {
        if (line < 0 || line >= firstRow.length) return;
        const index = rowIndexFor(rows, firstRow, line, column);
        listRef.current?.scrollToIndex({ index, viewPosition: 0.35, animated });
        if (!wrap) {
          const x = gutterWidth + leftPad + (column - rows[index].offset) * metrics.charWidth - viewport.width / 3;
          hScrollRef.current?.scrollTo({ x: Math.max(0, x), animated });
        }
      },
    }),
    [rows, firstRow, wrap, gutterWidth, leftPad, metrics.charWidth, viewport.width]
  );

  const renderItem = useCallback(
    ({ item, index }: ListRenderItemInfo<DisplayRow>) => {
      const lineMarks = marksByLine.get(item.line);
      let marks: Mark[] = [];
      if (lineMarks) {
        marks = lineMarks
          .filter((m) => m.end > item.offset && m.start < item.offset + item.text.length)
          .map((m) => ({ start: m.start - item.offset, end: m.end - item.offset, current: m.index === currentMatch }));
      }
      return (
        <CodeRow
          row={item}
          tokens={rowTokens(index, item)}
          marks={marks}
          gutterWidth={gutterWidth}
          leftPad={leftPad}
          showNumbers={lineNumbers}
          isError={errorLine === item.line}
          height={rowHeight}
          colors={c}
        />
      );
    },
    [marksByLine, currentMatch, rowTokens, gutterWidth, leftPad, lineNumbers, errorLine, rowHeight, c]
  );

  const getItemLayout = useCallback(
    (_: ArrayLike<DisplayRow> | null | undefined, index: number) => ({
      length: rowHeight,
      offset: space.sm + rowHeight * index,
      index,
    }),
    [rowHeight]
  );

  const onScrollToIndexFailed = useCallback((info: { index: number; averageItemLength: number }) => {
    listRef.current?.scrollToOffset({ offset: info.averageItemLength * info.index, animated: false });
    setTimeout(() => listRef.current?.scrollToIndex({ index: info.index, viewPosition: 0.35, animated: true }), 80);
  }, []);

  const list =
    viewport.height > 0 ? (
      <FlatList
        ref={listRef}
        data={rows}
        keyExtractor={(row) => `${row.line}:${row.offset}`}
        renderItem={renderItem}
        extraData={renderItem}
        getItemLayout={getItemLayout}
        onScrollToIndexFailed={onScrollToIndexFailed}
        initialNumToRender={60}
        maxToRenderPerBatch={60}
        windowSize={15}
        removeClippedSubviews={false}
        ListHeaderComponent={<View style={{ height: space.sm }} />}
        ListFooterComponent={<View style={{ height: bottomInset + space.xxl }} />}
        style={{ width: contentWidth, height: viewport.height }}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        indicatorStyle={theme.isDark ? 'white' : 'black'}
        testID={testID}
      />
    ) : null;

  return (
    <View style={styles.fill} onLayout={onLayout}>
      {probe}
      {wrap ? (
        list
      ) : (
        <ScrollView
          ref={hScrollRef}
          horizontal
          style={styles.fill}
          contentContainerStyle={{ width: contentWidth }}
          keyboardShouldPersistTaps="handled"
          indicatorStyle={theme.isDark ? 'white' : 'black'}
        >
          {list}
        </ScrollView>
      )}
    </View>
  );
});

const NO_TOKENS: Token[] = [];

/**
 * On web a one-line Text gets `white-space: nowrap`, which collapses indentation.
 * Monospaced content must keep every space.
 */
export const keepSpaces: TextStyle | undefined =
  Platform.OS === 'web' ? ({ whiteSpace: 'pre' } as unknown as TextStyle) : undefined;

interface CodeRowProps {
  row: DisplayRow;
  tokens: Token[];
  marks: Mark[];
  gutterWidth: number;
  leftPad: number;
  showNumbers: boolean;
  isError: boolean;
  height: number;
  colors: ColorTokens;
}

const CodeRow = memo(
  function CodeRow({ row, tokens, marks, gutterWidth, leftPad, showNumbers, isError, height, colors }: CodeRowProps) {
    const segments = useMemo(() => mergeSegments(row.text, tokens, marks), [row.text, tokens, marks]);
    return (
      <View style={[styles.row, { height }, isError && { backgroundColor: colors.destructiveTint }]}>
        {showNumbers ? (
          <Text
            variant="footnote"
            mono
            tabular
            color={isError ? 'destructive' : 'tertiary'}
            align="right"
            style={[styles.gutter, { width: gutterWidth }]}
            aria-hidden
            selectable={false}
          >
            {row.first ? row.line + 1 : ''}
          </Text>
        ) : null}
        <Text
          variant="footnote"
          mono
          selectable
          numberOfLines={1}
          style={[styles.code, { paddingLeft: leftPad }, keepSpaces]}
        >
          {segments.length === 0 ? ' ' : segments.map((seg, i) => <Span key={i} seg={seg} colors={colors} />)}
        </Text>
      </View>
    );
  },
  (a, b) =>
    a.row === b.row &&
    a.tokens === b.tokens &&
    a.height === b.height &&
    a.gutterWidth === b.gutterWidth &&
    a.leftPad === b.leftPad &&
    a.showNumbers === b.showNumbers &&
    a.isError === b.isError &&
    a.colors === b.colors &&
    sameMarks(a.marks, b.marks)
);

function sameMarks(a: Mark[], b: Mark[]) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i].start !== b[i].start || a[i].end !== b[i].end || a[i].current !== b[i].current) return false;
  }
  return true;
}

export function Span({ seg, colors }: { seg: Segment; colors: ColorTokens }) {
  const style = {
    color: seg.mark === 'current' ? colors.onAccent : seg.kind ? colors.syntax[seg.kind] : colors.textPrimary,
    backgroundColor: seg.mark === 'current' ? colors.accentFill : seg.mark === 'match' ? colors.warningTint : undefined,
  };
  return (
    <Text variant="footnote" mono color="inherit" style={style}>
      {seg.text}
    </Text>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  gutter: {
    paddingRight: space.sm,
  },
  code: {
    flex: 1,
    paddingRight: space.lg,
  },
});

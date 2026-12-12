import React, { memo, useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  LayoutChangeEvent,
  ListRenderItemInfo,
  PixelRatio,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { ColorTokens, layout, space, Text, typography, useAppTheme } from '../../ui';

export interface CsvTableProps {
  headers: string[];
  rows: string[][];
  /** Row indices to show (all, or the search results). */
  visible: number[];
  widths: number[];
  numeric: boolean[];
  /** Cells containing it are tinted. */
  query: string;
  /** Pending edits keyed "row:col" (row -1 = header). */
  edits: Map<string, string>;
  onCellPress: (row: number, column: number) => void;
  bottomInset?: number;
  /** Shown under the header when there are no rows to show. */
  emptyMessage?: string;
}

export function cellKey(row: number, column: number) {
  return `${row}:${column}`;
}

/** First line of a cell, with line breaks shown as ↵ (the full value opens on tap). */
function displayValue(value: string) {
  return value.includes('\n') || value.includes('\r') ? value.replace(/\r\n|\r|\n/g, ' ↵ ') : value;
}

/**
 * Spreadsheet-style table: sticky header row, row numbers, horizontal and
 * vertical scrolling, fixed row height (virtualised: thousands of rows stay smooth).
 */
export function CsvTable({
  headers,
  rows,
  visible,
  widths,
  numeric,
  query,
  edits,
  onCellPress,
  bottomInset = 0,
  emptyMessage,
}: CsvTableProps) {
  const theme = useAppTheme();
  const c = theme.colors;
  const [height, setHeight] = useState(0);
  const fontScale = Math.min(PixelRatio.getFontScale(), 2);
  const rowHeight = Math.ceil(typography.subhead.lineHeight * fontScale) + space.md * 2 - 4;
  const headerHeight = Math.ceil(typography.footnote.lineHeight * fontScale) + space.md * 2;
  const numberWidth = Math.max(layout.minTouchTarget, String(rows.length).length * 8 * fontScale + space.lg);
  const totalWidth = numberWidth + widths.reduce((a, b) => a + b, 0);
  const q = query.trim().toLowerCase();

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    setHeight((prev) => (prev === h ? prev : h));
  }, []);

  const header = useMemo(
    () => (
      <View style={{ backgroundColor: c.bgBase }}>
        <View
          style={[
            styles.row,
            { height: headerHeight, backgroundColor: c.fillSecondary, borderBottomColor: c.separator },
          ]}
        >
          <View style={[styles.numberCell, { width: numberWidth, borderRightColor: c.separator }]} />
          {headers.map((h, col) => {
            const value = edits.get(cellKey(-1, col)) ?? h;
            return (
              <Pressable
                key={col}
                onPress={() => onCellPress(-1, col)}
                accessibilityRole="button"
                accessibilityLabel={`Column ${value || col + 1}`}
                style={({ pressed }) => [
                  styles.cell,
                  { width: widths[col], borderRightColor: c.separator },
                  numeric[col] && styles.alignRight,
                  edits.has(cellKey(-1, col)) && { backgroundColor: c.accentTint },
                  pressed && { backgroundColor: c.fillPressed },
                ]}
              >
                <Text variant="footnote" weight="semibold" numberOfLines={1} align={numeric[col] ? 'right' : 'left'}>
                  {value || ' '}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    ),
    [c, headerHeight, numberWidth, headers, widths, numeric, edits, onCellPress]
  );

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<number>) => (
      <CsvRow
        rowIndex={item}
        cells={rows[item]}
        widths={widths}
        numeric={numeric}
        height={rowHeight}
        numberWidth={numberWidth}
        q={q}
        edits={edits}
        onCellPress={onCellPress}
        colors={c}
        headers={headers}
      />
    ),
    [rows, widths, numeric, rowHeight, numberWidth, q, edits, onCellPress, c, headers]
  );

  return (
    <View style={styles.fill} onLayout={onLayout}>
      {height > 0 ? (
        <ScrollView horizontal style={styles.fill} contentContainerStyle={{ width: Math.max(totalWidth, 1) }}>
          <FlatList
            data={visible}
            keyExtractor={(r) => String(r)}
            renderItem={renderItem}
            extraData={renderItem}
            ListHeaderComponent={header}
            stickyHeaderIndices={[0]}
            ListEmptyComponent={
              emptyMessage ? (
                <View style={styles.empty}>
                  <Text variant="subhead" color="secondary">
                    {emptyMessage}
                  </Text>
                </View>
              ) : null
            }
            ListFooterComponent={<View style={{ height: bottomInset + space.xxl }} />}
            getItemLayout={(_, index) => ({ length: rowHeight, offset: headerHeight + rowHeight * index, index })}
            initialNumToRender={30}
            maxToRenderPerBatch={30}
            windowSize={11}
            style={{ width: Math.max(totalWidth, 1), height }}
            directionalLockEnabled
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
            indicatorStyle={theme.isDark ? 'white' : 'black'}
            testID="csv-table"
          />
        </ScrollView>
      ) : null}
    </View>
  );
}

interface CsvRowProps {
  rowIndex: number;
  cells: string[];
  headers: string[];
  widths: number[];
  numeric: boolean[];
  height: number;
  numberWidth: number;
  q: string;
  edits: Map<string, string>;
  onCellPress: (row: number, column: number) => void;
  colors: ColorTokens;
}

const CsvRow = memo(function CsvRow({
  rowIndex,
  cells,
  headers,
  widths,
  numeric,
  height,
  numberWidth,
  q,
  edits,
  onCellPress,
  colors,
}: CsvRowProps) {
  return (
    <View style={[styles.row, { height, borderBottomColor: colors.separator }]}>
      <View style={[styles.numberCell, { width: numberWidth, borderRightColor: colors.separator }]}>
        <Text variant="caption1" color="tertiary" tabular numberOfLines={1} aria-hidden>
          {rowIndex + 1}
        </Text>
      </View>
      {widths.map((w, col) => {
        const key = cellKey(rowIndex, col);
        const edited = edits.has(key);
        const value = edited ? (edits.get(key) as string) : (cells[col] ?? '');
        const hit = q.length > 0 && value.toLowerCase().includes(q);
        return (
          <Pressable
            key={col}
            onPress={() => onCellPress(rowIndex, col)}
            accessibilityRole="button"
            accessibilityLabel={`${headers[col] || `Column ${col + 1}`}, row ${rowIndex + 1}: ${value || 'empty'}`}
            style={({ pressed }) => [
              styles.cell,
              { width: w, borderRightColor: colors.separator },
              numeric[col] && styles.alignRight,
              hit && { backgroundColor: colors.warningTint },
              edited && { backgroundColor: colors.accentTint },
              pressed && { backgroundColor: colors.fillPressed },
            ]}
          >
            <Text variant="subhead" numberOfLines={1} tabular={numeric[col]} align={numeric[col] ? 'right' : 'left'}>
              {displayValue(value)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  numberCell: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingRight: space.sm,
    borderRightWidth: StyleSheet.hairlineWidth,
  },
  cell: {
    justifyContent: 'center',
    paddingHorizontal: space.md,
    borderRightWidth: StyleSheet.hairlineWidth,
  },
  alignRight: {
    alignItems: 'flex-end',
  },
  empty: {
    padding: space.xxl,
  },
});

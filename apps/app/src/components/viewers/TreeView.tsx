import React, { forwardRef, memo, useCallback, useImperativeHandle, useRef } from 'react';
import { FlatList, ListRenderItemInfo, Pressable, StyleSheet, View } from 'react-native';
import { ColorTokens, Icon, space, Text, useAppTheme } from '../../ui';
import { Span } from './CodeView';
import { marksFor, mergeSegments, Segment, SyntaxKind } from './textSearch';
import { containerSummary, isContainer, Tree, TreeNode } from './tree';

export interface TreeViewHandle {
  /** Scrolls to a node; it must be visible (expand its ancestors first). */
  scrollToRow: (rowIndex: number) => void;
}

export interface TreeViewProps {
  tree: Tree;
  /** Visible node indices, in order. */
  rows: number[];
  collapsed: Set<number>;
  onToggle: (index: number) => void;
  onLongPress: (index: number) => void;
  language: 'json' | 'yaml';
  query: string;
  /** Node index of the current search match. */
  currentNode?: number;
  /** YAML stream: top-level items are documents. */
  multiDocument?: boolean;
  bottomInset?: number;
}

const INDENT = 14;
const MAX_INDENT_LEVELS = 12;
/** Very long strings are cut in the tree (the full value stays one long-press away). */
const MAX_VALUE_CHARS = 1500;

/** Collapsible JSON / YAML tree, virtualised. Tap a container to fold it; long-press any row for actions. */
export const TreeView = forwardRef<TreeViewHandle, TreeViewProps>(function TreeView(
  { tree, rows, collapsed, onToggle, onLongPress, language, query, currentNode, multiDocument, bottomInset = 0 },
  ref
) {
  const theme = useAppTheme();
  const listRef = useRef<FlatList<number>>(null);
  const rootIsContainer = tree.nodes.length > 0 && isContainer(tree.nodes[0]);
  // The root container itself is not drawn: its children start at the left edge.
  const data = rootIsContainer ? rows.slice(1) : rows;

  useImperativeHandle(
    ref,
    () => ({
      scrollToRow: (rowIndex) => {
        const index = rootIsContainer ? rowIndex - 1 : rowIndex;
        if (index >= 0) listRef.current?.scrollToIndex({ index, viewPosition: 0.35, animated: true });
      },
    }),
    [rootIsContainer]
  );

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<number>) => {
      const node = tree.nodes[item];
      return (
        <TreeRow
          node={node}
          depth={rootIsContainer ? node.depth - 1 : node.depth}
          collapsed={collapsed.has(item)}
          onToggle={onToggle}
          onLongPress={onLongPress}
          language={language}
          query={query}
          isCurrent={currentNode === item}
          documentLabel={!!multiDocument && node.parent === 0}
          colors={theme.colors}
        />
      );
    },
    [tree, rootIsContainer, collapsed, onToggle, onLongPress, language, query, currentNode, multiDocument, theme.colors]
  );

  return (
    <FlatList
      ref={listRef}
      data={data}
      keyExtractor={(i) => String(i)}
      renderItem={renderItem}
      extraData={renderItem}
      initialNumToRender={40}
      maxToRenderPerBatch={40}
      windowSize={15}
      onScrollToIndexFailed={(info) => {
        listRef.current?.scrollToOffset({ offset: info.averageItemLength * info.index, animated: false });
        setTimeout(() => listRef.current?.scrollToIndex({ index: info.index, viewPosition: 0.35, animated: true }), 80);
      }}
      ListHeaderComponent={<View style={{ height: space.xs }} />}
      ListFooterComponent={<View style={{ height: bottomInset + space.xxl }} />}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      indicatorStyle={theme.isDark ? 'white' : 'black'}
      testID="tree-view"
    />
  );
});

interface TreeRowProps {
  node: TreeNode;
  depth: number;
  collapsed: boolean;
  onToggle: (index: number) => void;
  onLongPress: (index: number) => void;
  language: 'json' | 'yaml';
  query: string;
  isCurrent: boolean;
  documentLabel: boolean;
  colors: ColorTokens;
}

function valueKind(node: TreeNode): SyntaxKind {
  switch (node.type) {
    case 'string':
    case 'date':
      return 'string';
    case 'number':
      return 'number';
    default:
      return 'keyword';
  }
}

function highlighted(text: string, kind: SyntaxKind | undefined, query: string, current: boolean): Segment[] {
  const marks = marksFor(text, query).map((m, i) => ({ ...m, current: current && i === 0 }));
  return mergeSegments(text, kind ? [{ start: 0, end: text.length, kind }] : [], marks);
}

const TreeRow = memo(function TreeRow({
  node,
  depth,
  collapsed,
  onToggle,
  onLongPress,
  language,
  query,
  isCurrent,
  documentLabel,
  colors,
}: TreeRowProps) {
  const container = isContainer(node);
  const expandable = container && node.childCount > 0;
  const indent = Math.min(Math.max(depth, 0), MAX_INDENT_LEVELS) * INDENT;

  let keyText: string | null = null;
  let keyKind: SyntaxKind = 'key';
  if (documentLabel && typeof node.key === 'number') {
    keyText = `Document ${node.key + 1}`;
  } else if (typeof node.key === 'number') {
    keyText = language === 'yaml' ? '-' : String(node.key);
    keyKind = 'punctuation';
  } else if (node.key !== null) {
    keyText = language === 'json' ? `"${node.key}"` : node.key;
  }

  let valueText = '';
  if (!container) {
    const raw = node.text.length > MAX_VALUE_CHARS ? `${node.text.slice(0, MAX_VALUE_CHARS)}…` : node.text;
    valueText = node.type === 'string' && language === 'json' ? `"${raw}"` : raw;
    if (node.type === 'string' && language === 'yaml' && raw === '') valueText = "''";
  }
  const separator =
    keyText === null ? '' : typeof node.key === 'number' && language === 'yaml' && !documentLabel ? ' ' : ': ';

  const keySegs = keyText !== null ? highlighted(keyText, keyKind, query, isCurrent) : [];
  const valueSegs = container
    ? []
    : highlighted(valueText, valueKind(node), query, isCurrent && keySegs.every((s) => !s.mark));

  const label = [keyText, container ? containerSummary(node) : valueText].filter(Boolean).join(': ');

  return (
    <Pressable
      onPress={expandable ? () => onToggle(node.index) : undefined}
      onLongPress={() => onLongPress(node.index)}
      delayLongPress={350}
      accessibilityRole={expandable ? 'button' : 'text'}
      accessibilityLabel={label}
      accessibilityHint={expandable ? (collapsed ? 'Expands' : 'Collapses') : 'Long-press to copy'}
      aria-expanded={expandable ? !collapsed : undefined}
      style={({ pressed }) => [
        styles.row,
        { paddingLeft: space.sm + indent },
        isCurrent && { backgroundColor: colors.fillSelected },
        pressed && { backgroundColor: colors.fillPressed },
      ]}
    >
      <View style={styles.chevron}>
        {expandable ? <Icon name={collapsed ? 'chevron-right' : 'chevron-down'} size={18} color="tertiary" /> : null}
      </View>
      <Text variant="footnote" mono selectable={!expandable} style={styles.text}>
        {keySegs.map((seg, i) => (
          <Span key={`k${i}`} seg={seg} colors={colors} />
        ))}
        {separator ? (
          <Text variant="footnote" mono color="inherit" style={{ color: colors.syntax.punctuation }}>
            {separator}
          </Text>
        ) : null}
        {container ? (
          <Text variant="footnote" color="secondary">
            {containerSummary(node)}
          </Text>
        ) : (
          valueSegs.map((seg, i) => <Span key={`v${i}`} seg={seg} colors={colors} />)
        )}
      </Text>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    minHeight: 34,
    paddingVertical: space.sm,
    paddingRight: space.lg,
  },
  chevron: {
    width: 22,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: space.xxs,
  },
  text: {
    flex: 1,
  },
});

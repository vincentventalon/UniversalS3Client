import React, { useCallback } from 'react';
import { FlatList, ListRenderItem, Platform, RefreshControl } from 'react-native';
import { getGridColumns, space, useAppTheme, useScreenLayout } from '../ui';
import { BrowserListProps, keyOf, useScrollMemory } from './browser/FileListView';
import type { BrowserItem, ViewMode } from './browser/types';
import { GridFileItem } from './GridFileItem';

interface GridViewProps extends BrowserListProps {
  /** 'grid' = large tiles (2 columns on iPhone), 'gridSmall' = small tiles (3 on iPhone). More columns on iPad / Mac. */
  viewMode: Exclude<ViewMode, 'list'>;
  showTitles: boolean;
}

const MIN_TILE = { grid: 130, gridSmall: 88 } as const;
const GAP = { grid: space.md, gridSmall: space.sm } as const;

/** Thumbnail grid. Column count follows the available width (iPhone, iPad, Mac). */
export function GridView({
  data,
  provider,
  bucketName,
  selecting,
  selected,
  header,
  empty,
  refreshing,
  onRefresh,
  initialScrollOffset,
  onScrollOffset,
  onPress,
  onLongPress,
  onMore,
  viewMode,
  showTitles,
}: GridViewProps) {
  const theme = useAppTheme();
  const { bottomInset, contentWidth, gutter } = useScreenLayout();
  const width = contentWidth - gutter * 2; // the Screen is unpadded: the grid owns its gutter
  const gap = GAP[viewMode];
  const { columns, itemWidth } = getGridColumns(width, MIN_TILE[viewMode], gap);
  const { listRef, onContentSizeChange, onScroll } = useScrollMemory(initialScrollOffset, onScrollOffset);

  const renderItem = useCallback<ListRenderItem<BrowserItem>>(
    ({ item }) => (
      <GridFileItem
        item={item}
        provider={provider}
        bucketName={bucketName}
        isSelected={selected.has(item.key)}
        isMultiSelect={selecting}
        showTitle={showTitles}
        itemWidth={itemWidth}
        onPress={onPress}
        onLongPress={onLongPress}
        onMore={onMore}
      />
    ),
    [provider, bucketName, selected, selecting, showTitles, itemWidth, onPress, onLongPress, onMore]
  );

  return (
    <FlatList
      // numColumns cannot change on the fly.
      key={`grid-${columns}`}
      ref={listRef}
      data={data as BrowserItem[]}
      keyExtractor={keyOf}
      renderItem={renderItem}
      numColumns={columns}
      extraData={selected}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      columnWrapperStyle={columns > 1 ? { gap, marginBottom: showTitles ? space.sm : gap } : undefined}
      contentContainerStyle={{ flexGrow: 1, paddingHorizontal: gutter, paddingBottom: bottomInset + space.xxl }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.textSecondary} />
      }
      onContentSizeChange={onContentSizeChange}
      onScroll={onScroll}
      scrollEventThrottle={64}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === 'ios' ? 'on-drag' : 'none'}
      initialNumToRender={24}
      maxToRenderPerBatch={24}
      windowSize={9}
      testID="file-grid"
    />
  );
}

import React, { ReactElement, useCallback, useRef } from 'react';
import {
  FlatList,
  ListRenderItem,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  RefreshControl,
} from 'react-native';
import type { S3Provider } from '../../types';
import { space, useAppTheme, useScreenLayout } from '../../ui';
import { FileRow, ItemHandlers } from './FileRow';
import type { BrowserItem } from './types';

export interface BrowserListProps extends ItemHandlers {
  data: readonly BrowserItem[];
  provider: S3Provider;
  bucketName: string;
  selecting: boolean;
  selected: ReadonlySet<string>;
  /** Search + sort + view controls, scrolls with the content. */
  header?: ReactElement | null;
  /** Shown when `data` is empty (empty folder, no search results). */
  empty?: ReactElement | null;
  refreshing: boolean;
  onRefresh: () => void;
  /** Where to put the list back when returning to a folder. */
  initialScrollOffset?: number;
  onScrollOffset?: (y: number) => void;
}

export function keyOf(item: BrowserItem) {
  return item.key;
}

/** Shared scroll bookkeeping for the list and the grid. */
export function useScrollMemory(initialScrollOffset: number | undefined, onScrollOffset?: (y: number) => void) {
  const restored = useRef(!initialScrollOffset);
  const listRef = useRef<FlatList<BrowserItem>>(null);
  const onContentSizeChange = useCallback(
    (_w: number, h: number) => {
      if (restored.current || !initialScrollOffset) return;
      if (h > initialScrollOffset) {
        restored.current = true;
        listRef.current?.scrollToOffset({ offset: initialScrollOffset, animated: false });
      }
    },
    [initialScrollOffset]
  );
  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => onScrollOffset?.(e.nativeEvent.contentOffset.y),
    [onScrollOffset]
  );
  return { listRef, onContentSizeChange, onScroll };
}

/** Full-bleed list of rows (Files "List" view). */
export function FileListView({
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
}: BrowserListProps) {
  const theme = useAppTheme();
  const { bottomInset } = useScreenLayout();
  const { listRef, onContentSizeChange, onScroll } = useScrollMemory(initialScrollOffset, onScrollOffset);

  const renderItem = useCallback<ListRenderItem<BrowserItem>>(
    ({ item, index }) => (
      <FileRow
        item={item}
        provider={provider}
        bucketName={bucketName}
        selecting={selecting}
        selected={selected.has(item.key)}
        separator={index > 0}
        onPress={onPress}
        onLongPress={onLongPress}
        onMore={onMore}
      />
    ),
    [provider, bucketName, selecting, selected, onPress, onLongPress, onMore]
  );

  return (
    <FlatList
      ref={listRef}
      data={data as BrowserItem[]}
      keyExtractor={keyOf}
      renderItem={renderItem}
      extraData={selected}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      contentContainerStyle={{ flexGrow: 1, paddingBottom: bottomInset + space.xxl }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.textSecondary} />
      }
      onContentSizeChange={onContentSizeChange}
      onScroll={onScroll}
      scrollEventThrottle={64}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === 'ios' ? 'on-drag' : 'none'}
      initialNumToRender={20}
      maxToRenderPerBatch={20}
      windowSize={11}
      testID="file-list"
    />
  );
}

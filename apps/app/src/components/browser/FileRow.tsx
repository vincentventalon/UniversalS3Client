import React, { memo } from 'react';
import { ActivityIndicator } from 'react-native';
import type { S3Provider } from '../../types';
import { FileIcon, IconButton, Row, useAppTheme } from '../../ui';
import { hasThumbnail, ImageThumbnail } from '../ImageThumbnail';
import { formatBytes, formatShortDate } from './format';
import type { BrowserItem } from './types';

export interface ItemHandlers {
  onPress: (item: BrowserItem) => void;
  onLongPress: (item: BrowserItem) => void;
  onMore: (item: BrowserItem) => void;
}

interface FileRowProps extends ItemHandlers {
  item: BrowserItem;
  provider: S3Provider;
  bucketName: string;
  selecting: boolean;
  selected: boolean;
  separator: boolean;
}

/** "12 KB · Today, 14:03" / "Folder" / "Uploading… 42%". */
export function itemSubtitle(item: BrowserItem): string {
  if (item.pending) return item.pending.label;
  if (item.isFolder) return 'Folder';
  const date = formatShortDate(item.lastModified);
  return date ? `${formatBytes(item.size)} · ${date}` : formatBytes(item.size);
}

/** One object in the list view. Memoised: the 130-item folder re-renders only rows that changed. */
export const FileRow = memo(function FileRow({
  item,
  provider,
  bucketName,
  selecting,
  selected,
  separator,
  onPress,
  onLongPress,
  onMore,
}: FileRowProps) {
  const theme = useAppTheme();
  const pending = !!item.pending;
  const leading =
    hasThumbnail(item) && !pending ? (
      <ImageThumbnail item={item} provider={provider} bucketName={bucketName} />
    ) : (
      <FileIcon name={item.name} isFolder={item.isFolder} />
    );

  const trailing = pending ? (
    <ActivityIndicator size="small" color={theme.colors.textSecondary} />
  ) : selecting ? null : (
    <IconButton
      icon="dots-horizontal"
      size="small"
      color="secondary"
      accessibilityLabel={`More actions for ${item.name}`}
      onPress={() => onMore(item)}
    />
  );

  return (
    <Row
      title={item.name}
      subtitle={itemSubtitle(item)}
      leading={leading}
      trailing={trailing}
      middleEllipsis
      selectable={selecting}
      selected={selected}
      separator={separator}
      disabled={pending}
      onPress={pending ? undefined : () => onPress(item)}
      onLongPress={pending ? undefined : () => onLongPress(item)}
      accessibilityLabel={`${item.name}, ${item.isFolder ? 'folder' : itemSubtitle(item)}`}
      accessibilityHint={selecting ? undefined : item.isFolder ? 'Opens the folder' : 'Shows the file'}
      accessibilityActions={pending ? undefined : [{ name: 'more', label: 'More actions' }]}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === 'more') onMore(item);
      }}
      testID={`file-row-${item.key}`}
    />
  );
});

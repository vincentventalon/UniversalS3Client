import React, { memo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { S3Provider } from '../types';
import {
  continuousCorners,
  FileIcon,
  hitSlopFor,
  Icon,
  IconButton,
  makeStyles,
  radius,
  SelectionIndicator,
  space,
  Text,
  useAppTheme,
} from '../ui';
import type { ItemHandlers } from './browser/FileRow';
import { itemSubtitle } from './browser/FileRow';
import { formatBytes } from './browser/format';
import type { BrowserItem } from './browser/types';
import { hasThumbnail, ImageThumbnail } from './ImageThumbnail';

interface GridFileItemProps extends ItemHandlers {
  item: BrowserItem;
  provider: S3Provider;
  bucketName: string;
  isSelected: boolean;
  isMultiSelect: boolean;
  /** Name and size under the tile. When off, images are shown bare and other tiles carry their name inside. */
  showTitle: boolean;
  /** Tile side, computed by the grid. */
  itemWidth: number;
}

const MORE_BADGE = 26;

/** A square tile: thumbnail for images, file-kind glyph otherwise. */
export const GridFileItem = memo(function GridFileItem({
  item,
  provider,
  bucketName,
  isSelected,
  isMultiSelect,
  showTitle,
  itemWidth,
  onPress,
  onLongPress,
  onMore,
}: GridFileItemProps) {
  const theme = useAppTheme();
  const s = useStyles();
  const pending = !!item.pending;
  const image = hasThumbnail(item) && !pending;
  const nameInTile = !showTitle && !image;
  const compact = itemWidth < 120;

  return (
    <Pressable
      onPress={pending ? undefined : () => onPress(item)}
      onLongPress={pending ? undefined : () => onLongPress(item)}
      disabled={pending}
      accessibilityRole={isMultiSelect ? 'checkbox' : 'button'}
      accessibilityLabel={`${item.name}, ${item.isFolder ? 'folder' : itemSubtitle(item)}`}
      aria-checked={isMultiSelect ? isSelected : undefined}
      aria-disabled={pending || undefined}
      accessibilityActions={pending ? undefined : [{ name: 'more', label: 'More actions' }]}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === 'more') onMore(item);
      }}
      style={({ pressed }) => [{ width: itemWidth, opacity: pressed ? 0.7 : pending ? 0.5 : 1 }]}
      testID={`file-tile-${item.key}`}
    >
      <View
        style={[
          s.tile,
          { width: itemWidth, height: itemWidth },
          isSelected && { borderColor: theme.colors.accent, borderWidth: 2 },
        ]}
      >
        {image ? (
          <ImageThumbnail item={item} provider={provider} bucketName={bucketName} size={itemWidth} fillContainer />
        ) : (
          <View style={[s.glyph, nameInTile && s.glyphRaised]}>
            <FileIcon
              name={item.name}
              isFolder={item.isFolder}
              size={Math.round(itemWidth * (nameInTile ? 0.38 : 0.46))}
              variant="glyph"
            />
          </View>
        )}
        {nameInTile ? (
          <Text
            variant={compact ? 'caption2' : 'caption1'}
            numberOfLines={1}
            ellipsizeMode="middle"
            align="center"
            style={s.innerName}
          >
            {item.name}
          </Text>
        ) : null}
        {pending ? (
          <View style={s.pendingOverlay}>
            <ActivityIndicator size="small" color={theme.colors.textSecondary} />
          </View>
        ) : null}
        {isMultiSelect && !pending ? (
          <SelectionIndicator selected={isSelected} variant="overlay" style={s.check} />
        ) : null}
        {compact && showTitle && !isMultiSelect && !pending ? (
          // Small tiles: the caption is too narrow to share with a button, so "…" sits on the tile.
          <Pressable
            onPress={() => onMore(item)}
            hitSlop={hitSlopFor(MORE_BADGE)}
            accessibilityRole="button"
            accessibilityLabel={`More actions for ${item.name}`}
            style={({ pressed }) => [
              s.moreBadge,
              {
                backgroundColor: image ? theme.colors.overlay : theme.colors.fillSecondary,
                opacity: pressed ? 0.6 : 1,
              },
            ]}
          >
            <Icon name="dots-horizontal" size={18} color={image ? 'onAccent' : 'secondary'} />
          </Pressable>
        ) : null}
      </View>
      {showTitle ? (
        <View style={s.caption}>
          <View style={s.captionTexts}>
            <Text variant={compact ? 'caption1' : 'footnote'} weight="medium" numberOfLines={1} ellipsizeMode="middle">
              {item.name}
            </Text>
            <Text variant="caption2" color="secondary" numberOfLines={1} tabular>
              {item.pending ? item.pending.label : item.isFolder ? 'Folder' : formatBytes(item.size)}
            </Text>
          </View>
          {!compact && !isMultiSelect && !pending ? (
            <IconButton
              icon="dots-horizontal"
              size="small"
              color="secondary"
              accessibilityLabel={`More actions for ${item.name}`}
              onPress={() => onMore(item)}
              style={s.more}
            />
          ) : null}
        </View>
      ) : null}
    </Pressable>
  );
});

const useStyles = makeStyles((t) => ({
  tile: {
    borderRadius: radius.lg,
    backgroundColor: t.colors.surface,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    ...continuousCorners,
  },
  glyph: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyphRaised: {
    bottom: space.lg,
  },
  innerName: {
    position: 'absolute',
    left: space.xs,
    right: space.xs,
    bottom: space.sm,
  },
  pendingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  check: {
    position: 'absolute',
    top: space.sm,
    right: space.sm,
  },
  moreBadge: {
    position: 'absolute',
    top: space.xs + 2,
    right: space.xs + 2,
    width: MORE_BADGE,
    height: MORE_BADGE,
    borderRadius: MORE_BADGE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  caption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: space.xs + 2,
    minHeight: 40,
  },
  captionTexts: {
    flex: 1,
    paddingLeft: space.xxs,
  },
  more: {
    marginRight: -space.xs,
  },
}));

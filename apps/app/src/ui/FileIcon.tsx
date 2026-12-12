import React from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import { layout, useAppTheme } from '../theme';
import { getFileIconName, getFileKind } from './fileKind';
import { Icon, IconTile } from './Icon';

export interface FileIconProps {
  /** Object name (or key): the extension decides the kind. */
  name: string;
  isFolder?: boolean;
  /** Tile side in pt. Default 36 (list rows). Grid tiles: pass the tile size. */
  size?: number;
  /** 'tile' (default): tinted rounded square. 'glyph': coloured glyph only. */
  variant?: 'tile' | 'glyph';
  style?: StyleProp<ViewStyle>;
}

/** File-kind icon with its tint (folder, image, video, audio, document, code, archive, other). */
export function FileIcon({
  name,
  isFolder = false,
  size = layout.fileIconSize,
  variant = 'tile',
  style,
}: FileIconProps) {
  const theme = useAppTheme();
  const kind = getFileKind(name, isFolder);
  const tint = theme.colors.fileKind[kind];
  const icon = getFileIconName(name, isFolder);
  if (variant === 'glyph') {
    return <Icon name={icon} size={size} color={tint.fg} />;
  }
  return <IconTile icon={icon} colors={tint} size={size} style={style} />;
}

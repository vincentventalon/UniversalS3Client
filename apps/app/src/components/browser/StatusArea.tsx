import React from 'react';
import { View } from 'react-native';
import { ClipboardData, clipboardItems } from '../../context/ClipboardContext';
import {
  Button,
  continuousCorners,
  IconButton,
  IconTile,
  layout,
  makeStyles,
  ProgressBanner,
  radius,
  space,
  Text,
  useScreenLayout,
} from '../../ui';
import { describeItems, formatBytes } from './format';
import { parentPath } from './paths';
import type { Activity } from './useActivities';

interface StatusAreaProps {
  clipboard: ClipboardData | null;
  /** False while the folder is not loaded (nothing to paste into yet). */
  showClipboard: boolean;
  onPaste: () => void;
  onClearClipboard: () => void;
  activities: Activity[];
  onDismissActivity: (id: string) => void;
}

/** "Copied from …" source line: bucket and folder of the first copied item. */
export function clipboardSource(clipboard: ClipboardData, lead: 'From' | 'from' = 'From'): string {
  const folder = parentPath(clipboard.item.key).replace(/\/$/, '');
  return `${lead} ${clipboard.sourceBucket}${folder ? `/${folder}` : ''}`;
}

/**
 * Sticky strip under the header: what the clipboard holds (with Paste) and the
 * batches running in the background (uploads, copies, deletes). Renders nothing when idle.
 */
export function StatusArea({
  clipboard,
  showClipboard,
  onPaste,
  onClearClipboard,
  activities,
  onDismissActivity,
}: StatusAreaProps) {
  const s = useStyles();
  const { gutter, maxWidth } = useScreenLayout();
  const items = clipboardItems(clipboard);
  const clip = showClipboard && clipboard && items.length > 0;
  if (!clip && activities.length === 0) return null;

  return (
    <View style={s.strip}>
      <View
        style={[s.column, { paddingHorizontal: gutter, maxWidth: Number.isFinite(maxWidth) ? maxWidth : undefined }]}
      >
        {clip ? (
          <View style={s.card} testID="clipboard-card" aria-live="polite">
            <IconTile icon="clipboard-outline" size={30} style={s.icon} />
            <View style={s.texts}>
              <Text variant="subhead" weight="semibold" numberOfLines={1} ellipsizeMode="middle">
                {describeItems(items)}
              </Text>
              <Text variant="footnote" color="secondary" numberOfLines={1} ellipsizeMode="middle">
                {items.length === 1
                  ? `${items[0].isFolder ? 'Folder' : formatBytes(items[0].size)} · ${clipboardSource(clipboard, 'from')}`
                  : clipboardSource(clipboard)}
              </Text>
            </View>
            <Button
              title="Paste"
              icon="content-paste"
              size="small"
              variant="secondary"
              onPress={onPaste}
              accessibilityLabel={`Paste ${describeItems(items)} here`}
            />
            <IconButton
              icon="close"
              size="small"
              color="secondary"
              accessibilityLabel="Clear clipboard"
              onPress={onClearClipboard}
            />
          </View>
        ) : null}
        {activities.map((a) => (
          <ProgressBanner
            key={a.id}
            title={a.title}
            subtitle={a.subtitle}
            progress={a.progress}
            status={a.status}
            icon={a.icon}
            onCancel={a.onCancel}
            action={a.action}
            onDismiss={() => onDismissActivity(a.id)}
            style={s.activity}
          />
        ))}
      </View>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  strip: {
    backgroundColor: t.colors.bgGrouped,
    borderBottomWidth: layout.hairline,
    borderBottomColor: t.colors.separator,
    paddingTop: space.sm,
  },
  column: {
    width: '100%',
    alignSelf: 'center',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: t.colors.surface,
    borderRadius: radius.lg,
    paddingLeft: space.md,
    paddingRight: space.xs,
    paddingVertical: space.sm,
    marginBottom: space.sm,
    minHeight: layout.minTouchTarget + space.sm,
    gap: space.xs,
    ...continuousCorners,
  },
  icon: {
    marginRight: space.sm,
  },
  texts: {
    flex: 1,
  },
  activity: {
    marginBottom: space.sm,
  },
}));

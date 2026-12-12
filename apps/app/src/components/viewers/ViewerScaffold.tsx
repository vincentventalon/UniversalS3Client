import React, { ReactNode, useState } from 'react';
import { View } from 'react-native';
import type { S3Object } from '../../types';
import {
  ActionSheet,
  ActionSheetAction,
  Banner,
  EmptyState,
  ErrorState,
  Header,
  HeaderButton,
  IconButton,
  IconName,
  LoadingState,
  makeStyles,
  Screen,
  space,
  StateAction,
} from '../../ui';
import { formatBytes } from './format';
import type { ObjectContent } from './useObjectContent';
import { DEFAULT_PREVIEW_BYTES, utf8ByteLength } from './useObjectContent';

export interface ViewerEditing {
  /** Under the file name (default "Editing"). */
  subtitle?: string;
  canSave: boolean;
  saving: boolean;
  onCancel: () => void;
  onSave: () => void;
}

export interface ViewerScaffoldProps {
  object: S3Object;
  content: ObjectContent;
  /** Header subtitle once loaded ("200 rows · 6 columns"). Defaults to the size. */
  subtitle?: string;
  onBack: () => void;
  backLabel?: string;
  /** Extra header icon buttons, left of the "…" menu (search…). */
  headerRight?: ReactNode;
  /** Actions of the "…" menu (copy, wrap, edit…). */
  menuActions?: ActionSheetAction[];
  /** Line under the menu title (e.g. why Edit is unavailable). */
  menuMessage?: string;
  /** Under the title, only when the content is shown (segmented control, search bar). */
  accessory?: ReactNode;
  /** Full-bleed strip under the header when the content is shown (parse error…). */
  banner?: ReactNode;
  /** Edit mode: the header becomes Cancel / Save. */
  editing?: ViewerEditing;
  /** Content loaded but has nothing to show. */
  isEmpty?: boolean;
  empty?: { icon: IconName; title: string; message?: string; action?: StateAction };
  /** The loaded content. */
  children?: ReactNode;
  previewBytes?: number;
  testID?: string;
}

/**
 * One frame for the text, JSON, YAML and CSV viewers: header (file name, back,
 * actions, "…" menu), every load state (loading, too large, error with retry,
 * empty, partial), and the edit-mode header.
 */
export function ViewerScaffold({
  object,
  content,
  subtitle,
  onBack,
  backLabel,
  headerRight,
  menuActions,
  menuMessage,
  accessory,
  banner,
  editing,
  isEmpty = false,
  empty,
  children,
  previewBytes = DEFAULT_PREVIEW_BYTES,
  testID,
}: ViewerScaffoldProps) {
  const s = useStyles();
  const [menuOpen, setMenuOpen] = useState(false);
  const { state } = content;
  const ready = state.status === 'ready';
  const size = ready ? state.size : object.size;

  const header = editing ? (
    <Header
      title={object.name}
      subtitle={editing.subtitle ?? 'Editing'}
      titleMiddleEllipsis
      left={<HeaderButton title="Cancel" onPress={editing.onCancel} disabled={editing.saving} />}
      right={
        <HeaderButton
          title="Save"
          emphasized
          onPress={editing.onSave}
          disabled={!editing.canSave}
          loading={editing.saving}
        />
      }
    />
  ) : (
    <Header
      title={object.name}
      subtitle={ready ? (subtitle ?? formatBytes(size)) : formatBytes(object.size)}
      titleMiddleEllipsis
      onBack={onBack}
      backLabel={backLabel}
      right={
        ready ? (
          <>
            {headerRight}
            {menuActions && menuActions.length > 0 ? (
              <IconButton
                icon="dots-horizontal-circle-outline"
                accessibilityLabel="More"
                onPress={() => setMenuOpen(true)}
              />
            ) : null}
          </>
        ) : undefined
      }
    >
      {ready && !isEmpty ? accessory : undefined}
    </Header>
  );

  let body: ReactNode;
  let topBanner: ReactNode = null;
  if (state.status === 'loading') {
    body = (
      <LoadingState
        label={
          state.mode === 'partial'
            ? `Loading the first ${formatBytes(previewBytes)}…`
            : `Loading ${formatBytes(object.size)}…`
        }
      />
    );
  } else if (state.status === 'tooLarge') {
    body = (
      <EmptyState
        icon="file-alert-outline"
        title={`This file is ${formatBytes(object.size)}`}
        message="Opening all of it downloads the whole file, which can be slow and use mobile data. You can look at the beginning first."
        action={{ label: `Show First ${formatBytes(previewBytes)}`, onPress: () => content.load('partial') }}
        secondaryAction={{ label: 'Open Entire File', onPress: () => content.load('full') }}
      />
    );
  } else if (state.status === 'error') {
    body = (
      <ErrorState
        title={state.error.title}
        message={state.error.message}
        icon={state.error.icon}
        onRetry={content.retry}
        secondaryAction={{ label: 'Go Back', onPress: onBack }}
        details={[
          { label: 'Error', value: state.error.details },
          { label: 'Path', value: object.key },
        ]}
      />
    );
  } else if (isEmpty && empty) {
    body = <EmptyState icon={empty.icon} title={empty.title} message={empty.message} action={empty.action} />;
  } else {
    body = children;
    if (state.partial && !editing) {
      topBanner = (
        <Banner
          variant="bar"
          tone="info"
          message={`Showing the first ${formatBytes(utf8ByteLength(state.text))} of ${formatBytes(state.size)}.`}
          action={{ label: 'Load All', onPress: () => content.load('full') }}
        />
      );
    }
  }

  return (
    <Screen
      header={header}
      background="base"
      padded={false}
      width="full"
      testID={testID}
      banner={
        ready && (topBanner || banner) ? (
          <View style={s.banners}>
            {topBanner}
            {banner}
          </View>
        ) : undefined
      }
    >
      {body}
      {menuActions ? (
        <ActionSheet
          visible={menuOpen}
          onDismiss={() => setMenuOpen(false)}
          title={object.name}
          message={menuMessage}
          actions={menuActions}
        />
      ) : null}
    </Screen>
  );
}

const useStyles = makeStyles(() => ({
  banners: {
    gap: space.none,
  },
}));

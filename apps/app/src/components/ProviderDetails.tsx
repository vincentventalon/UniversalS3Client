import NetInfo from '@react-native-community/netinfo';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import { clipboardItems, useClipboard } from '../context/ClipboardContext';
import { extractBucketName } from '../services/s3Service';
import { S3Object, S3Provider } from '../types';
import {
  ActionSheet,
  ActionSheetAction,
  Breadcrumbs,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Header,
  HeaderButton,
  IconButton,
  OfflineBanner,
  OptionSheet,
  PromptDialog,
  Screen,
  space,
  Toolbar,
  useDialog,
  useScreenLayout,
  useToast,
} from '../ui';
import { BrowserSkeleton } from './browser/BrowserSkeleton';
import { useBrowserPrefs } from './browser/browserPrefs';
import { describeS3Error } from './browser/errors';
import { FileListView } from './browser/FileListView';
import { FolderToolbar } from './browser/FolderToolbar';
import { deleteConfirmation, describeItems, formatBytes, formatLongDate, plural } from './browser/format';
import { validateName } from './browser/nameValidation';
import { breadcrumbSegments, folderName, parentPath, pathParts } from './browser/paths';
import { applyPending } from './browser/pending';
import { pickDocuments, pickPhotos } from './browser/pickers';
import { DEFAULT_ASCENDING, describeDirection, filterItems, nextSortOrder, sortItems } from './browser/sortFilter';
import { clipboardSource, StatusArea } from './browser/StatusArea';
import type { BrowserItem, SortKey, ViewMode } from './browser/types';
import { useActivities } from './browser/useActivities';
import { countFolderFiles, useFileOperations } from './browser/useFileOperations';
import { useFolderListing } from './browser/useFolderListing';
import { useSelection } from './browser/useSelection';
import { GridView } from './GridView';
import ObjectDetails from './ObjectDetails';

interface ProviderDetailsProps {
  provider: S3Provider;
  onBack: () => void;
}

/** Back-button label: the parent's name when it fits, else "Back" (the title must keep its room). */
function backLabelFor(label: string, wide: boolean) {
  return label.length <= (wide ? 24 : 12) ? label : 'Back';
}

const SORT_KEYS: SortKey[] = ['name', 'date', 'size', 'kind'];
const SORT_NAMES: Record<SortKey, string> = { name: 'Name', date: 'Date Modified', size: 'Size', kind: 'Kind' };

interface DeleteRequest {
  items: S3Object[];
  counts: { files: number; capped: boolean } | null;
  visible: boolean;
}

/** The bucket browser: folders, files, selection, and every operation on them. */
function ProviderDetails({ provider, onBack }: ProviderDetailsProps) {
  const bucketName = useMemo(() => extractBucketName(provider), [provider]);
  const providerLabel = provider.name.split(' - ')[0] || provider.type;
  const toast = useToast();
  const dialog = useDialog();
  const { clipboardData, clearClipboard } = useClipboard();
  const [prefs, setPrefs] = useBrowserPrefs();

  const [path, setPath] = useState('');
  const [query, setQuery] = useState('');
  const [detailsItem, setDetailsItem] = useState<S3Object | null>(null);
  const [offline, setOffline] = useState(false);

  // Sheets and dialogs: the target is kept while the closing animation runs.
  const [actionTarget, setActionTarget] = useState<BrowserItem | null>(null);
  const [actionsVisible, setActionsVisible] = useState(false);
  const [addVisible, setAddVisible] = useState(false);
  const [moreVisible, setMoreVisible] = useState(false);
  const [sortVisible, setSortVisible] = useState(false);
  const [renameTarget, setRenameTarget] = useState<S3Object | null>(null);
  const [renameVisible, setRenameVisible] = useState(false);
  const [newFolderVisible, setNewFolderVisible] = useState(false);
  const [deleteRequest, setDeleteRequest] = useState<DeleteRequest | null>(null);

  const listing = useFolderListing(provider, bucketName, path);
  const activities = useActivities();
  const itemsRef = useRef<BrowserItem[]>([]);
  const ops = useFileOperations({
    provider,
    bucketName,
    path,
    getItems: () => itemsRef.current,
    reload: listing.reload,
    invalidate: listing.invalidate,
    activities,
  });

  const items = useMemo(() => applyPending(listing.items, ops.pendingOps, path), [listing.items, ops.pendingOps, path]);
  itemsRef.current = items;
  const visible = useMemo(() => sortItems(filterItems(items, query), prefs.sort), [items, query, prefs.sort]);
  const visibleKeys = useMemo(() => visible.filter((i) => !i.pending).map((i) => i.key), [visible]);
  const selection = useSelection(visibleKeys);
  const selectedItems = useMemo(
    () => visible.filter((i) => selection.selected.has(i.key)),
    [visible, selection.selected]
  );

  const depth = pathParts(path).length;
  const currentLabel = depth ? folderName(path) : bucketName;
  const clipItems = clipboardItems(clipboardData);

  // A different connection in the same mounted screen starts at its root.
  useEffect(() => {
    setPath('');
    setQuery('');
    setDetailsItem(null);
  }, [provider.id]);

  // Offline: banner, and retry by itself when the connection comes back.
  const wasOffline = useRef(false);
  const retryRef = useRef(listing.retry);
  retryRef.current = listing.retry;
  const statusRef = useRef(listing.status);
  statusRef.current = listing.status;
  useEffect(
    () =>
      NetInfo.addEventListener((state) => {
        const isOffline = state.isConnected === false;
        setOffline(isOffline);
        if (wasOffline.current && !isOffline && statusRef.current === 'error') retryRef.current();
        wasOffline.current = isOffline;
      }),
    []
  );

  // Scroll position per folder, restored when coming back up.
  const scrollOffsets = useRef(new Map<string, number>());
  const pathRef = useRef(path);
  pathRef.current = path;
  const onScrollOffset = useCallback((y: number) => scrollOffsets.current.set(pathRef.current, y), []);

  const goTo = useCallback(
    (next: string) => {
      setPath(next);
      setQuery('');
      selection.end();
    },
    [selection]
  );
  const goUp = useCallback(() => goTo(parentPath(pathRef.current)), [goTo]);

  const refresh = useCallback(async () => {
    const error = await listing.refresh();
    if (error)
      toast.show({ type: 'error', title: 'Couldn’t refresh', message: describeS3Error(error, bucketName).message });
  }, [listing, toast, bucketName]);

  // ---------------------------------------------------------------------------
  // Item interactions (stable callbacks: rows are memoised)
  // ---------------------------------------------------------------------------

  const latest = useRef({ selection, goTo });
  latest.current = { selection, goTo };

  const onItemPress = useCallback((item: BrowserItem) => {
    if (item.pending) return;
    const { selection: sel, goTo: go } = latest.current;
    if (sel.selecting) sel.toggle(item.key);
    else if (item.isFolder) go(item.key);
    else setDetailsItem(item);
  }, []);
  const openActions = useCallback((item: BrowserItem) => {
    if (item.pending) return;
    setActionTarget(item);
    setActionsVisible(true);
  }, []);
  const onItemLongPress = useCallback(
    (item: BrowserItem) => {
      const sel = latest.current.selection;
      if (sel.selecting) sel.toggle(item.key);
      else openActions(item);
    },
    [openActions]
  );

  const askDelete = useCallback(
    (targets: S3Object[]) => {
      if (targets.length === 0) return;
      setDeleteRequest({ items: targets, counts: null, visible: true });
      const folders = targets.filter((t) => t.isFolder);
      if (folders.length === 0) return;
      Promise.all(folders.map((f) => countFolderFiles(provider, bucketName, f.key))).then(
        (results) => {
          const counts = {
            files: results.reduce((sum, r) => sum + r.files, 0),
            capped: results.some((r) => r.capped),
          };
          setDeleteRequest((current) => (current && current.items === targets ? { ...current, counts } : current));
        },
        () => {} // the generic "and everything in it" wording stays
      );
    },
    [provider, bucketName]
  );

  const openRename = useCallback((item: S3Object) => {
    setRenameTarget(item);
    setRenameVisible(true);
  }, []);

  // ---------------------------------------------------------------------------
  // Upload
  // ---------------------------------------------------------------------------

  const uploadFiles = useCallback(async () => {
    try {
      const picked = await pickDocuments();
      if (picked) await ops.upload(picked);
    } catch {
      toast.error('Couldn’t open the file picker. Try again.');
    }
  }, [ops, toast]);

  const uploadPhotos = useCallback(async () => {
    try {
      const picked = await pickPhotos();
      if (picked === 'denied') {
        const open = await dialog.confirm({
          title: 'Allow Access to Photos',
          message: 'To upload photos, allow Universal S3 Client to access your photo library in Settings.',
          confirmLabel: 'Open Settings',
          cancelLabel: 'Not Now',
        });
        if (open && Platform.OS !== 'web') Linking.openSettings().catch(() => {});
        return;
      }
      if (picked) await ops.upload(picked);
    } catch {
      toast.error('Couldn’t open your photo library. Try again.');
    }
  }, [ops, toast, dialog]);

  // ---------------------------------------------------------------------------
  // Sheets
  // ---------------------------------------------------------------------------

  const itemActions: ActionSheetAction[] = actionTarget
    ? [
        actionTarget.isFolder
          ? { label: 'Open', icon: 'folder-open-outline', onPress: () => goTo(actionTarget.key) }
          : { label: 'Get Info', icon: 'information-outline', onPress: () => setDetailsItem(actionTarget) },
        { label: 'Rename', icon: 'pencil-outline', onPress: () => openRename(actionTarget) },
        { label: 'Copy', icon: 'content-copy', onPress: () => ops.copyItems([actionTarget]) },
        { label: 'Copy Path', icon: 'link-variant', onPress: () => ops.copyPaths([actionTarget.key]) },
        { label: 'Select', icon: 'checkbox-marked-circle-outline', onPress: () => selection.begin(actionTarget.key) },
        { label: 'Delete', icon: 'trash-can-outline', destructive: true, onPress: () => askDelete([actionTarget]) },
      ]
    : [];
  const actionMessage = actionTarget
    ? actionTarget.isFolder
      ? 'Folder'
      : [formatBytes(actionTarget.size), formatLongDate(actionTarget.lastModified)].filter(Boolean).join(' · ')
    : undefined;

  const addActions: ActionSheetAction[] = [
    ...(clipItems.length > 0
      ? [
          {
            label: clipItems.length === 1 ? `Paste “${clipItems[0].name}”` : `Paste ${describeItems(clipItems)}`,
            icon: 'content-paste' as const,
            onPress: () => {
              ops.paste();
            },
          },
        ]
      : []),
    { label: 'Upload Files', icon: 'file-upload-outline', onPress: uploadFiles },
    { label: 'Upload Photos', icon: 'image-multiple-outline', onPress: uploadPhotos },
    { label: 'New Folder', icon: 'folder-plus-outline', onPress: () => setNewFolderVisible(true) },
  ];

  const grid = prefs.viewMode !== 'list';
  const moreActions: ActionSheetAction[] = [
    {
      label: 'Select',
      icon: 'checkbox-multiple-marked-circle-outline',
      disabled: visibleKeys.length === 0,
      onPress: () => selection.begin(),
    },
    {
      label: depth ? 'Copy Folder Path' : 'Copy Bucket Path',
      icon: 'link-variant',
      onPress: () => ops.copyPaths([path]),
    },
    { label: 'Refresh', icon: 'refresh', onPress: refresh },
    ...(grid
      ? [
          {
            label: prefs.showNamesInGrid ? 'Hide Names' : 'Show Names',
            icon: prefs.showNamesInGrid ? ('format-text-variant-outline' as const) : ('format-text' as const),
            onPress: () => setPrefs({ showNamesInGrid: !prefs.showNamesInGrid }),
          },
        ]
      : []),
    ...(depth ? [{ label: 'All Buckets', icon: 'home-outline' as const, onPress: onBack }] : []),
  ];

  // ---------------------------------------------------------------------------
  // Header, footer, status
  // ---------------------------------------------------------------------------

  const allSelected = visibleKeys.length > 0 && selection.count === visibleKeys.length;
  const segments = useMemo(() => breadcrumbSegments(bucketName, path), [bucketName, path]);
  // Outside the Screen's context this reads the window: gutter and isWide are all we need here.
  const { isWide } = useScreenLayout();

  // Kept while selecting too, so entering selection mode doesn't shift the list.
  const breadcrumbs = depth ? (
    <Breadcrumbs
      segments={segments}
      onPress={(index) => goTo(segments[index].key)}
      maxSegmentWidth={isWide ? 280 : 160}
    />
  ) : null;

  const header = selection.selecting ? (
    <Header
      title={selection.count ? `${selection.count.toLocaleString()} Selected` : 'Select Items'}
      left={
        <HeaderButton
          title={allSelected ? 'Deselect All' : 'Select All'}
          disabled={visibleKeys.length === 0}
          onPress={() => (allSelected ? selection.clear() : selection.selectAll(visibleKeys))}
        />
      }
      right={<HeaderButton title="Done" emphasized onPress={selection.end} />}
    >
      {breadcrumbs}
    </Header>
  ) : (
    <Header
      title={currentLabel}
      subtitle={depth ? undefined : providerLabel}
      onBack={depth ? goUp : onBack}
      backLabel={depth ? backLabelFor(folderName(parentPath(path)) || bucketName, isWide) : 'Buckets'}
      right={
        <>
          <IconButton
            icon="plus"
            accessibilityLabel="Add"
            accessibilityHint="Upload files or photos, create a folder, or paste"
            disabled={listing.status !== 'ready'}
            onPress={() => setAddVisible(true)}
            testID="add-button"
          />
          <IconButton
            icon="dots-horizontal-circle-outline"
            accessibilityLabel="More"
            onPress={() => setMoreVisible(true)}
            testID="more-button"
          />
        </>
      }
    >
      {breadcrumbs}
    </Header>
  );

  const footer = selection.selecting ? (
    <Toolbar
      actions={[
        {
          icon: 'content-copy',
          label: 'Copy',
          disabled: selection.count === 0,
          onPress: () => {
            ops.copyItems(selectedItems);
            selection.end();
          },
        },
        {
          icon: 'link-variant',
          label: selection.count > 1 ? 'Copy Paths' : 'Copy Path',
          disabled: selection.count === 0,
          onPress: () => ops.copyPaths(selectedItems.map((i) => i.key)),
        },
        {
          icon: 'trash-can-outline',
          label: 'Delete',
          destructive: true,
          disabled: selection.count === 0,
          onPress: () => askDelete(selectedItems),
        },
      ]}
    />
  ) : undefined;

  const banner = (
    <>
      <OfflineBanner visible={offline} onRetry={listing.status === 'error' ? listing.retry : undefined} />
      <StatusArea
        clipboard={clipboardData}
        showClipboard={listing.status === 'ready'}
        onPaste={() => {
          ops.paste();
        }}
        onClearClipboard={clearClipboard}
        activities={activities.list}
        onDismissActivity={activities.finish}
      />
    </>
  );

  // ---------------------------------------------------------------------------
  // Content
  // ---------------------------------------------------------------------------

  const fileCount = items.filter((i) => !i.isFolder).length;
  const totalBytes = items.reduce((sum, i) => sum + (i.isFolder ? 0 : i.size), 0);
  // listBucketObjects reads one page (S3 returns at most 1,000 keys): say so instead of pretending it's all.
  const truncated = listing.items.length >= 1000;
  const summary = query.trim()
    ? `${visible.length.toLocaleString()} of ${plural(items.length, 'item')}`
    : truncated
      ? `First ${plural(items.length, 'item')} shown`
      : `${plural(items.length, 'item')}${fileCount > 0 ? ` · ${formatBytes(totalBytes)}` : ''}`;

  const toolbar =
    items.length > 0 ? (
      <FolderToolbar
        query={query}
        onQueryChange={setQuery}
        searchPlaceholder="Search in this folder"
        summary={summary}
        compactSummary={query.trim() || truncated ? summary : plural(items.length, 'item')}
        sort={prefs.sort}
        onSortPress={() => setSortVisible(true)}
        viewMode={prefs.viewMode}
        onViewModeChange={(viewMode: ViewMode) => setPrefs({ viewMode })}
        horizontalPadding={grid ? 0 : space.lg}
      />
    ) : null;

  const pasteAction =
    clipItems.length > 0
      ? {
          // The clipboard card above names what is pasted.
          label: 'Paste Here',
          icon: 'content-paste' as const,
          onPress: () => {
            ops.paste();
          },
        }
      : null;
  const empty =
    items.length === 0 ? (
      <EmptyState
        icon="folder-open-outline"
        title={depth ? 'This folder is empty' : 'This bucket is empty'}
        message={
          depth ? 'Upload files here or create a folder inside it.' : 'Upload files or create a folder to get started.'
        }
        action={{ label: 'Upload Files', icon: 'tray-arrow-up', onPress: uploadFiles }}
        secondaryAction={
          pasteAction ?? { label: 'New Folder', icon: 'folder-plus-outline', onPress: () => setNewFolderVisible(true) }
        }
        testID="empty-folder"
      />
    ) : (
      <EmptyState
        icon="magnify"
        title={`No results for “${query.trim()}”`}
        message="Only this folder is searched. Check the spelling or open another folder."
        fill={false}
      />
    );

  let content: React.ReactNode;
  if (listing.status === 'loading') {
    content = <BrowserSkeleton viewMode={prefs.viewMode} showNames={prefs.showNamesInGrid} />;
  } else if (listing.status === 'error') {
    const described = describeS3Error(listing.error, bucketName);
    content = (
      <ErrorState
        title={offline ? 'You’re offline' : described.title}
        message={offline ? 'Connect to the internet to browse this bucket.' : described.message}
        icon={offline ? 'wifi-off' : described.icon}
        onRetry={listing.retry}
        retrying={listing.retrying}
        secondaryAction={{ label: 'All Buckets', onPress: onBack }}
        details={[
          { label: 'Bucket', value: bucketName },
          { label: 'Folder', value: path || '/' },
          { label: 'Endpoint', value: provider.endpoint },
          { label: 'Region', value: provider.region || '—' },
          { label: 'Error', value: described.technical },
        ]}
        testID="browser-error"
      />
    );
  } else {
    const listProps = {
      data: visible,
      provider,
      bucketName,
      selecting: selection.selecting,
      selected: selection.selected,
      header: toolbar,
      empty,
      refreshing: listing.refreshing,
      onRefresh: refresh,
      initialScrollOffset: scrollOffsets.current.get(path),
      onScrollOffset,
      onPress: onItemPress,
      onLongPress: onItemLongPress,
      onMore: openActions,
    };
    content =
      prefs.viewMode === 'list' ? (
        <FileListView key={`list|${path}`} {...listProps} />
      ) : (
        <GridView key={`grid|${path}`} {...listProps} viewMode={prefs.viewMode} showTitles={prefs.showNamesInGrid} />
      );
  }

  const deleteCopy = deleteRequest ? deleteConfirmation(deleteRequest.items, deleteRequest.counts) : null;
  const siblingNames = items.map((i) => i.name);

  return (
    <View style={styles.fill}>
      <View
        style={styles.fill}
        importantForAccessibility={detailsItem ? 'no-hide-descendants' : 'auto'}
        aria-hidden={detailsItem ? true : undefined}
      >
        <Screen
          header={header}
          banner={banner}
          footer={footer}
          background="base"
          padded={false}
          width={grid ? 'wide' : 'readable'}
        >
          {content}
        </Screen>
      </View>

      <ActionSheet
        visible={actionsVisible}
        onDismiss={() => setActionsVisible(false)}
        title={actionTarget?.name}
        message={actionMessage}
        actions={itemActions}
        testID="item-actions"
      />
      <ActionSheet
        visible={addVisible}
        onDismiss={() => setAddVisible(false)}
        title={`Add to “${currentLabel}”`}
        message={
          clipboardData && clipItems.length
            ? `Clipboard: ${describeItems(clipItems)}, ${clipboardSource(clipboardData, 'from')}`
            : undefined
        }
        actions={addActions}
        testID="add-actions"
      />
      <ActionSheet
        visible={moreVisible}
        onDismiss={() => setMoreVisible(false)}
        title={currentLabel}
        actions={moreActions}
        testID="more-actions"
      />
      <OptionSheet<SortKey>
        visible={sortVisible}
        onDismiss={() => setSortVisible(false)}
        title="Sort By"
        value={prefs.sort.key}
        options={SORT_KEYS.map((key) => ({
          value: key,
          label: SORT_NAMES[key],
          description:
            key === prefs.sort.key
              ? `${describeDirection(prefs.sort)} · choose again to reverse`
              : key === 'kind'
                ? 'Folders, then files by type'
                : describeDirection({ key, ascending: DEFAULT_ASCENDING[key] }),
        }))}
        onSelect={(key) => setPrefs({ sort: nextSortOrder(prefs.sort, key) })}
      />

      <PromptDialog
        visible={newFolderVisible}
        title="New Folder"
        message={`In “${currentLabel}”`}
        placeholder="Folder name"
        confirmLabel="Create"
        autoCapitalize="none"
        validate={(value) =>
          // While it fades out, the new folder is already a sibling: don't flash "already exists".
          newFolderVisible ? validateName(value, { siblings: siblingNames, folder: path, isFolder: true }) : null
        }
        onSubmit={(name) => {
          setNewFolderVisible(false);
          ops.createFolder(name);
        }}
        onCancel={() => setNewFolderVisible(false)}
        testID="new-folder-dialog"
      />
      <PromptDialog
        visible={renameVisible}
        title={renameTarget?.isFolder ? 'Rename Folder' : 'Rename File'}
        initialValue={renameTarget?.name ?? ''}
        // Files: the name without its extension. Folders: the whole name (a dot there is not an extension).
        selectBaseName={!renameTarget?.isFolder || !renameTarget.name.includes('.')}
        confirmLabel="Rename"
        validate={(value) =>
          renameTarget && renameVisible
            ? validateName(value, {
                siblings: siblingNames,
                folder: path,
                isFolder: renameTarget.isFolder,
                currentName: renameTarget.name,
              })
            : null
        }
        onSubmit={(name) => {
          setRenameVisible(false);
          if (renameTarget) ops.rename(renameTarget, name);
        }}
        onCancel={() => setRenameVisible(false)}
        testID="rename-dialog"
      />
      <ConfirmDialog
        visible={!!deleteRequest?.visible}
        title={deleteCopy?.title ?? ''}
        message={deleteCopy?.message}
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (!deleteRequest) return;
          const targets = deleteRequest.items;
          setDeleteRequest({ ...deleteRequest, visible: false });
          if (selection.selecting) selection.end();
          ops.remove(targets);
        }}
        onCancel={() => setDeleteRequest((d) => (d ? { ...d, visible: false } : d))}
        onClosed={() => setDeleteRequest((d) => (d && !d.visible ? null : d))}
        testID="delete-dialog"
      />

      {detailsItem ? (
        <View style={StyleSheet.absoluteFill}>
          <ObjectDetails
            provider={provider}
            bucketName={bucketName}
            object={detailsItem}
            onBack={() => {
              setDetailsItem(null);
              listing.reload();
            }}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
});

export default ProviderDetails;

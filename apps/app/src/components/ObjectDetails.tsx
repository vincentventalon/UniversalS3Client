import * as Clipboard from 'expo-clipboard';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Platform, Share, View } from 'react-native';
import { copyFile, deleteObject, getObjectUrl, getSignedObjectUrl, listBucketObjects } from '../services/s3Service';
import type { S3Object, S3Provider } from '../types';
import {
  Banner,
  Button,
  ConfirmDialog,
  Header,
  IconButton,
  makeStyles,
  OptionSheet,
  PromptDialog,
  Row,
  Screen,
  Section,
  space,
  Text,
  useScreenLayout,
  useToast,
} from '../ui';
import { getFileKind } from '../ui/fileKind';
import { isCsvFile, isImageFile, isJsonFile, isTextFile, isYamlFile } from '../utils/fileUtils';
import CsvViewer from './CsvViewer';
import JsonViewer from './JsonViewer';
import TextViewer from './TextViewer';
import {
  DEFAULT_LINK_EXPIRY,
  describeKind,
  encodeKeyForUrl,
  expiryLabel,
  formatBytes,
  formatExactBytes,
  formatExactDate,
  formatExpiry,
  formatFriendlyDate,
  LINK_EXPIRY_OPTIONS,
  parentFolderName,
  parentPrefix,
  validateFileName,
} from './viewers/format';
import { actionErrorReason, looksLikeText } from './viewers/loadErrors';
import { ExcerptPreview, FullImageView, IconPreview, ImagePreview } from './viewers/ObjectPreview';
import { useObjectProbe } from './viewers/useObjectProbe';
import YamlViewer from './YamlViewer';

/** What changed from the details screen, so the file list can refresh. */
export type ObjectChange =
  | { type: 'renamed'; previousKey: string; object: S3Object }
  | { type: 'deleted'; object: S3Object }
  | { type: 'saved'; object: S3Object };

interface ObjectDetailsProps {
  provider: S3Provider;
  bucketName: string;
  object: S3Object;
  onBack: () => void;
  /**
   * Optional. Called after a rename, a delete or a save from a viewer. The
   * screen goes back by itself after a delete; after a rename it stays, showing
   * the new name. Use it to refresh the list the user returns to.
   */
  onObjectChanged?: (change: ObjectChange) => void;
}

type ViewerKind = 'csv' | 'json' | 'yaml' | 'text';
type Mode = 'details' | 'viewer' | 'image';

function viewerFor(name: string): ViewerKind | null {
  if (isJsonFile(name)) return 'json';
  if (isYamlFile(name)) return 'yaml';
  if (isCsvFile(name)) return 'csv';
  if (isTextFile(name)) return 'text';
  return null;
}

const VIEW_LABEL: Record<ViewerKind, string> = {
  csv: 'View Table',
  json: 'View JSON',
  yaml: 'View YAML',
  text: 'View Text',
};

const TEXTUAL_TYPE = /^(text\/|application\/(json|xml|x-yaml|yaml|javascript|x-sh|toml|sql|x-ndjson))/i;

/**
 * Details of one object: preview, name and kind, link sharing with an explicit
 * expiry, metadata, rename and delete; opens the text / JSON / YAML / CSV viewers
 * and a full-screen image.
 */
function ObjectDetails({ provider, bucketName, object, onBack, onObjectChanged }: ObjectDetailsProps) {
  const s = useStyles();
  const toast = useToast();
  const { contentWidth, windowHeight } = useScreenLayout();

  const [current, setCurrent] = useState<S3Object>(object);
  useEffect(() => setCurrent(object), [object]);
  const [mode, setMode] = useState<Mode>('details');

  const isFolder = current.isFolder;
  const isImage = !isFolder && isImageFile(current.name);
  const knownViewer = isFolder ? null : viewerFor(current.name);
  const kind = getFileKind(current.name, isFolder);
  // Unknown or "code" extensions (.toml, .sql, Dockerfile…) get a peek to see if they are text.
  const sniff = !isFolder && !knownViewer && (kind === 'other' || kind === 'code') && current.size <= 50 * 1024 * 1024;
  const probe = useObjectProbe(provider, bucketName, current, { excerpt: !!knownViewer || sniff });
  const probeState = probe.state;
  const sniffedText =
    sniff &&
    probeState.status === 'ready' &&
    probeState.excerpt !== null &&
    (TEXTUAL_TYPE.test(probeState.contentType ?? '') || looksLikeText(probeState.excerpt));
  const viewer: ViewerKind | null = knownViewer ?? (sniffedText ? 'text' : null);
  const contentType = probeState.status === 'ready' ? probeState.contentType : null;
  // Path-style public URL; the key is URL-encoded in what gets copied (spaces, accents…).
  const publicUrl = getObjectUrl(provider, bucketName, current.key);
  const publicUrlEncoded = getObjectUrl(provider, bucketName, encodeKeyForUrl(current.key));

  // Link sharing
  const [expiry, setExpiry] = useState(DEFAULT_LINK_EXPIRY);
  const [expiryOpen, setExpiryOpen] = useState(false);
  const [busy, setBusy] = useState<'copy' | 'share' | 'open' | null>(null);

  const signed = useCallback(
    (seconds: number) => getSignedObjectUrl(provider, bucketName, current.key, seconds),
    [provider, bucketName, current.key]
  );

  const copyText = useCallback(
    async (text: string, message: string) => {
      try {
        await Clipboard.setStringAsync(text);
        toast.success(message);
      } catch {
        toast.error('Couldn’t copy to the clipboard.');
      }
    },
    [toast]
  );

  const copyLink = async () => {
    setBusy('copy');
    try {
      const link = await signed(expiry);
      await copyText(link, `Link copied · works ${formatExpiry(expiry)}`);
    } catch (e) {
      toast.error(`Couldn’t create a link: ${actionErrorReason(e)}.`);
    } finally {
      setBusy(null);
    }
  };

  const shareLink = async () => {
    setBusy('share');
    let link: string | null = null;
    try {
      link = await signed(expiry);
      const result =
        Platform.OS === 'ios'
          ? await Share.share({ url: link }, { subject: current.name })
          : await Share.share(
              { message: link, title: current.name, url: link },
              { dialogTitle: `Share “${current.name}”` }
            );
      if (result.action === Share.sharedAction) toast.success(`Link shared · works ${formatExpiry(expiry)}`);
    } catch (e) {
      const message = e instanceof Error ? e.message : '';
      if (/abort|cancel|did not share/i.test(message)) return;
      if (link) {
        // No share sheet (desktop browsers): hand over the link through the clipboard instead.
        await copyText(link, `Sharing isn’t available here, so the link was copied · works ${formatExpiry(expiry)}`);
      } else {
        toast.error(`Couldn’t create a link: ${actionErrorReason(e)}.`);
      }
    } finally {
      setBusy(null);
    }
  };

  const openInBrowser = async () => {
    setBusy('open');
    try {
      await Linking.openURL(await signed(3600));
    } catch (e) {
      toast.error(`Couldn’t open “${current.name}”: ${actionErrorReason(e)}.`);
    } finally {
      setBusy(null);
    }
  };

  const sharePath = async () => {
    try {
      await Share.share({ message: current.key }, { subject: current.name });
    } catch (e) {
      const message = e instanceof Error ? e.message : '';
      if (/abort|cancel|did not share/i.test(message)) return;
      await copyText(current.key, 'Path copied');
    }
  };

  // Rename / delete. Toasts are shown once the dialog is gone (they draw under modals).
  const afterClose = useRef<(() => void) | null>(null);
  const runAfterClose = () => {
    const fn = afterClose.current;
    afterClose.current = null;
    fn?.();
  };
  const [renameOpen, setRenameOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const rename = async (value: string) => {
    const newName = value.trim();
    if (newName === current.name) {
      setRenameOpen(false);
      return;
    }
    const prefix = parentPrefix(current.key);
    const newKey = prefix + newName;
    try {
      const siblings = await listBucketObjects(provider, bucketName, prefix);
      if (siblings.some((o) => o.key === newKey || o.key === `${newKey}/`)) {
        throw new Error(`“${newName}” already exists in this folder. Choose another name.`);
      }
    } catch (e) {
      if (e instanceof Error && e.message.includes('already exists')) throw e;
      // Listing failed (permissions…): the copy below will report real problems.
    }
    try {
      // copyFile URL-encodes non-ASCII copy sources itself (accents, "—", emoji).
      await copyFile(provider, bucketName, current.key, newKey);
    } catch (e) {
      throw new Error(`Couldn’t rename: ${actionErrorReason(e)}.`);
    }
    const previousKey = current.key;
    const renamed: S3Object = { ...current, key: newKey, name: newName, fullPath: newKey };
    let leftover = false;
    try {
      await deleteObject(provider, bucketName, previousKey);
    } catch {
      leftover = true;
    }
    setCurrent(renamed);
    onObjectChanged?.({ type: 'renamed', previousKey, object: renamed });
    afterClose.current = () =>
      leftover
        ? toast.error(`Copied as “${newName}”, but “${current.name}” couldn’t be removed. Delete it from the list.`)
        : toast.success(`Renamed to “${newName}”`);
    setRenameOpen(false);
  };

  const remove = async () => {
    try {
      await deleteObject(provider, bucketName, current.key);
      afterClose.current = () => {
        toast.success(`Deleted “${current.name}”`);
        onObjectChanged?.({ type: 'deleted', object: current });
        onBack();
      };
    } catch (e) {
      afterClose.current = () => toast.error(`Couldn’t delete “${current.name}”: ${actionErrorReason(e)}.`);
    }
    setDeleteOpen(false);
  };

  const onSaved = useCallback(
    (size: number) => {
      const saved: S3Object = { ...current, size, lastModified: new Date() };
      setCurrent(saved);
      onObjectChanged?.({ type: 'saved', object: saved });
    },
    [current, onObjectChanged]
  );

  // Sub-screens
  const backToDetails = useCallback(() => setMode('details'), []);
  if (mode === 'viewer' && viewer) {
    const props = { provider, bucketName, object: current, onBack: backToDetails, backLabel: 'Info', onSaved };
    if (viewer === 'csv') return <CsvViewer {...props} />;
    if (viewer === 'json') return <JsonViewer {...props} />;
    if (viewer === 'yaml') return <YamlViewer {...props} />;
    return <TextViewer {...props} />;
  }
  if (mode === 'image' && isImage) {
    return (
      <FullImageView
        provider={provider}
        bucketName={bucketName}
        object={current}
        onBack={backToDetails}
        onShare={shareLink}
      />
    );
  }

  const previewWidth = contentWidth;
  const notFound = probeState.status === 'error' && probeState.error.title === 'File not found';
  let preview: React.ReactNode;
  if (isImage) {
    preview = (
      <ImagePreview
        key={current.key}
        provider={provider}
        bucketName={bucketName}
        object={current}
        width={previewWidth}
        maxHeight={Math.round(Math.min(windowHeight * 0.5, 480))}
        onOpen={() => setMode('image')}
      />
    );
  } else if (viewer && !notFound) {
    preview = (
      <ExcerptPreview
        probe={probeState}
        language={viewer === 'text' ? 'plain' : viewer}
        onOpen={() => setMode('viewer')}
        onRetry={probe.reload}
        openLabel={VIEW_LABEL[viewer]}
        size={current.size}
        width={previewWidth}
      />
    );
  } else {
    preview = <IconPreview object={current} width={previewWidth} />;
  }

  const kindText = isFolder ? 'Folder' : describeKind(current.name);
  const showOpenButton = !isFolder && !isImage && !viewer && !(sniff && probeState.status === 'loading');

  return (
    <Screen
      header={
        <Header
          onBack={onBack}
          backLabel={parentFolderName(current.key, bucketName)}
          right={
            isFolder ? undefined : (
              <IconButton
                icon="export-variant"
                accessibilityLabel="Share Link"
                onPress={shareLink}
                loading={busy === 'share'}
              />
            )
          }
        />
      }
      scroll
      testID="object-details"
    >
      {notFound ? (
        <Banner
          tone="warning"
          title="This file isn’t in the bucket anymore"
          message="It may have been moved, renamed or deleted from another device. Go back and refresh the folder."
          style={s.banner}
        />
      ) : null}
      <View style={s.hero}>
        {preview}
        <Text variant="title3" align="center" selectable style={s.name} testID="object-name">
          {current.name}
        </Text>
        <Text variant="subhead" color="secondary" align="center">
          {isFolder ? 'Folder' : `${kindText} · ${formatBytes(current.size)}`}
        </Text>
        {showOpenButton ? (
          <Button
            title="Open in Browser"
            icon="open-in-new"
            onPress={openInBrowser}
            loading={busy === 'open'}
            style={s.primary}
          />
        ) : null}
      </View>

      {!isFolder ? (
        <Section
          title="Share a Link"
          footer={`Anyone with the link can download this file ${formatExpiry(expiry)}, without your keys.`}
        >
          <Row title="Copy Link" icon="link-variant" onPress={copyLink} disabled={busy === 'copy'} testID="copy-link" />
          <Row title="Share Link…" icon="export-variant" onPress={shareLink} disabled={busy === 'share'} />
          <Row
            title="Link Expires After"
            icon="timer-outline"
            iconTone="neutral"
            value={expiryLabel(expiry)}
            accessory="chevron"
            onPress={() => setExpiryOpen(true)}
            testID="link-expiry"
          />
        </Section>
      ) : null}

      <Section
        title="Information"
        footer={
          isFolder
            ? undefined
            : 'The URL only works if the bucket allows public reads. For a private file, share a link instead.'
        }
      >
        <Row title="Kind" value={kindText} />
        {!isFolder ? (
          <Row
            title="Size"
            accessibilityLabel={`Size, ${formatBytes(current.size)}, ${formatExactBytes(current.size)}`}
            trailing={
              <InfoValue
                primary={formatBytes(current.size)}
                secondary={current.size >= 1024 ? formatExactBytes(current.size) : undefined}
              />
            }
          />
        ) : null}
        {!isFolder ? (
          <Row
            title="Modified"
            accessibilityLabel={`Modified, ${formatExactDate(current.lastModified)}`}
            trailing={
              <InfoValue
                primary={formatFriendlyDate(current.lastModified)}
                secondary={current.lastModified ? formatExactDate(current.lastModified) : undefined}
              />
            }
          />
        ) : null}
        {contentType ? <Row title="Content Type" trailing={<InfoValue primary={contentType} mono />} /> : null}
        <Row title="Bucket" value={bucketName} />
        <Row
          title="Path"
          subtitle={current.key}
          subtitleMono
          subtitleLines={8}
          onPress={() => copyText(current.key, 'Path copied')}
          accessibilityHint="Copies the path"
          accessibilityActions={[{ name: 'share', label: 'Share Path' }]}
          onAccessibilityAction={(e) => {
            if (e.nativeEvent.actionName === 'share') sharePath();
          }}
          trailing={
            <IconButton icon="export-variant" size="small" accessibilityLabel="Share Path" onPress={sharePath} />
          }
          testID="path-row"
        />
        {!isFolder ? (
          <Row
            title="URL"
            subtitle={publicUrl}
            subtitleMono
            subtitleLines={8}
            onPress={() => copyText(publicUrlEncoded, 'URL copied')}
            accessibilityHint="Copies the URL"
            trailing={
              <IconButton
                icon="content-copy"
                size="small"
                accessibilityLabel="Copy URL"
                onPress={() => copyText(publicUrlEncoded, 'URL copied')}
              />
            }
          />
        ) : null}
      </Section>
      {!isFolder ? (
        <Section>
          {!showOpenButton ? (
            <Row title="Open in Browser" icon="open-in-new" onPress={openInBrowser} disabled={busy === 'open'} />
          ) : null}
          <Row title="Rename…" icon="pencil-outline" onPress={() => setRenameOpen(true)} testID="rename-row" />
          <Row
            title="Delete…"
            icon="trash-can-outline"
            destructive
            onPress={() => setDeleteOpen(true)}
            testID="delete-row"
          />
        </Section>
      ) : null}

      <OptionSheet
        visible={expiryOpen}
        onDismiss={() => setExpiryOpen(false)}
        title="Link Expires After"
        options={LINK_EXPIRY_OPTIONS.map((o) => ({
          value: String(o.seconds),
          label: o.label,
          description: `Works ${formatExpiry(o.seconds)}`,
        }))}
        value={String(expiry)}
        onSelect={(v) => setExpiry(Number(v))}
      />
      <PromptDialog
        visible={renameOpen}
        title="Rename"
        message={`In ${parentPrefix(current.key) || `${bucketName} (top level)`}`}
        initialValue={current.name}
        selectBaseName
        confirmLabel="Rename"
        validate={validateFileName}
        onSubmit={rename}
        onCancel={() => setRenameOpen(false)}
        onClosed={runAfterClose}
        testID="rename-dialog"
      />
      <ConfirmDialog
        visible={deleteOpen}
        title={`Delete “${current.name}”?`}
        message="This file will be permanently deleted. This can’t be undone."
        confirmLabel="Delete"
        destructive
        onConfirm={remove}
        onCancel={() => setDeleteOpen(false)}
        onClosed={runAfterClose}
        testID="delete-dialog"
      />
    </Screen>
  );
}

/** Right-aligned value with an optional second, more precise line. */
function InfoValue({ primary, secondary, mono }: { primary: string; secondary?: string; mono?: boolean }) {
  const s = useStyles();
  return (
    <View style={s.infoValue}>
      <Text
        variant={mono ? 'subhead' : 'body'}
        mono={mono}
        color="secondary"
        align="right"
        numberOfLines={2}
        selectable
      >
        {primary}
      </Text>
      {secondary ? (
        <Text variant="caption1" color="secondary" align="right" tabular numberOfLines={2}>
          {secondary}
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  banner: {
    marginBottom: space.lg,
  },
  hero: {
    alignItems: 'center',
    marginBottom: space.xxl,
  },
  name: {
    marginTop: space.lg,
    marginBottom: space.xxs,
  },
  primary: {
    marginTop: space.lg,
    alignSelf: 'stretch',
  },
  infoValue: {
    alignItems: 'flex-end',
    maxWidth: 230,
    flexShrink: 1,
  },
}));

export default ObjectDetails;

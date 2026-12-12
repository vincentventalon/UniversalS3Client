import * as Clipboard from 'expo-clipboard';
import { useCallback, useRef, useState } from 'react';
import { clipboardItems, useClipboard } from '../../context/ClipboardContext';
import {
  copyFile,
  copyFileCrossBucket,
  copyFolder,
  copyFolderCrossBucket,
  createEmptyObject,
  deleteFolder,
  deleteObject,
  listBucketObjects,
  renameFile,
  renameFolder,
  uploadFile,
} from '../../services/s3Service';
import type { S3Object, S3Provider } from '../../types';
import { useDialog, useToast } from '../../ui';
import { describeS3Error } from './errors';
import { describeItems, plural } from './format';
import { childKey, folderName, isSameOrInside, toS3Uri, uniqueName } from './paths';
import type { PendingOp } from './pending';
import type { Activities } from './useActivities';
import type { BrowserItem } from './types';

/** A local file to upload (document picker or photo library). */
export interface UploadSource {
  uri: string;
  name: string;
  size?: number | null;
  mimeType?: string | null;
}

type NewPendingOp = PendingOp extends infer T ? (T extends PendingOp ? Omit<T, 'id'> : never) : never;

function sentence(text: string) {
  const t = text.trim();
  if (!t) return t;
  return `${t.charAt(0).toUpperCase()}${t.slice(1)}${/[.!?]$/.test(t) ? '' : '.'}`;
}

/** Files (not folder markers) under a folder, for the delete confirmation. Capped at 1000 (one page). */
export async function countFolderFiles(
  provider: S3Provider,
  bucketName: string,
  folderKey: string
): Promise<{ files: number; capped: boolean }> {
  // An empty delimiter lists the folder recursively.
  const all = await listBucketObjects(provider, bucketName, folderKey, '');
  const files = all.filter((o) => !o.isFolder).length;
  return { files, capped: all.length >= 1000 };
}

interface Options {
  provider: S3Provider;
  bucketName: string;
  /** Folder on screen. */
  path: string;
  /** Items of the folder on screen, pending ones included (for name conflicts). Read at call time. */
  getItems: () => readonly BrowserItem[];
  reload: () => Promise<unknown>;
  invalidate: (path: string) => void;
  activities: Activities;
}

/**
 * Every change the browser makes to a bucket: new folder, rename, delete, copy,
 * paste, upload. Each shows up at once as a pending row, reports progress for
 * long batches and ends with a toast (or an error banner for partial failures).
 */
export function useFileOperations({ provider, bucketName, path, getItems, reload, invalidate, activities }: Options) {
  const toast = useToast();
  const dialog = useDialog();
  const { clipboardData, setClipboardData } = useClipboard();
  const [pendingOps, setPendingOps] = useState<PendingOp[]>([]);
  const seq = useRef(0);
  const pathRef = useRef(path);
  pathRef.current = path;
  const getItemsRef = useRef(getItems);
  getItemsRef.current = getItems;

  const addOps = useCallback((ops: NewPendingOp[]) => {
    const withIds = ops.map((op) => ({ ...op, id: `p${++seq.current}` }) as PendingOp);
    setPendingOps((current) => [...current, ...withIds]);
    return withIds.map((op) => op.id);
  }, []);
  const patchOp = useCallback((id: string, patch: { label?: string; progress?: number; settled?: boolean }) => {
    setPendingOps((current) => current.map((op) => (op.id === id && op.type !== 'hide' ? { ...op, ...patch } : op)));
  }, []);
  const removeOps = useCallback((ids: readonly string[]) => {
    const drop = new Set(ids);
    setPendingOps((current) => current.filter((op) => !drop.has(op.id)));
  }, []);

  /** Bring a folder's listing up to date after a change (reload it if on screen, else forget its cache). */
  const settle = useCallback(
    async (folder: string) => {
      if (pathRef.current === folder) await reload();
      else invalidate(folder);
    },
    [reload, invalidate]
  );

  const namesInFolder = () => new Set(getItemsRef.current().map((i) => i.name));

  // -------------------------------------------------------------------------
  // New folder
  // -------------------------------------------------------------------------

  const createFolder = useCallback(
    async (name: string) => {
      const folder = pathRef.current;
      const key = childKey(folder, name, true);
      const ids = addOps([
        {
          type: 'add',
          folder,
          label: 'Creating…',
          item: { key, name, isFolder: true, size: 0, lastModified: null, fullPath: key },
        },
      ]);
      try {
        // A zero-byte "name/" marker, so the empty folder exists for every S3 tool.
        await createEmptyObject(provider, bucketName, key);
        await settle(folder);
      } catch (error) {
        toast.show({
          type: 'error',
          title: `Couldn’t create “${name}”`,
          message: sentence(describeS3Error(error, bucketName).reason),
        });
      } finally {
        removeOps(ids);
      }
    },
    [addOps, removeOps, settle, provider, bucketName, toast]
  );

  // -------------------------------------------------------------------------
  // Rename
  // -------------------------------------------------------------------------

  const rename = useCallback(
    async (item: S3Object, newName: string) => {
      if (newName === item.name) return;
      const folder = pathRef.current;
      const newKey = childKey(folder, newName, item.isFolder);
      const ids = addOps([
        { type: 'hide', folder, key: item.key },
        {
          type: 'add',
          folder,
          label: 'Renaming…',
          item: { ...item, key: newKey, name: newName, fullPath: newKey },
        },
      ]);
      try {
        if (item.isFolder) await renameFolder(provider, bucketName, item.key, newKey);
        else await renameFile(provider, bucketName, item.key, newKey);
        await settle(folder);
      } catch (error) {
        toast.show({
          type: 'error',
          title: `Couldn’t rename “${item.name}”`,
          message: sentence(describeS3Error(error, bucketName).reason),
        });
        // A folder rename copies then deletes: show what is really there now.
        await settle(folder);
      } finally {
        removeOps(ids);
      }
    },
    [addOps, removeOps, settle, provider, bucketName, toast]
  );

  // -------------------------------------------------------------------------
  // Delete
  // -------------------------------------------------------------------------

  const remove = useCallback(
    async (targets: readonly S3Object[]) => {
      if (targets.length === 0) return;
      const folder = pathRef.current;
      const ids = addOps(
        targets.map((t) => ({ type: 'busy', folder, key: t.key, label: 'Deleting…' }) as NewPendingOp)
      );
      const long = targets.length > 1 || targets.some((t) => t.isFolder);
      const activity = long
        ? activities.start({
            title: `Deleting ${describeItems(targets)}`,
            subtitle: targets.length > 1 ? `1 of ${targets.length} · ${targets[0].name}` : undefined,
            progress: targets.length > 1 ? 0 : undefined,
            icon: 'trash-can-outline',
          })
        : null;
      const deleted: S3Object[] = [];
      const failed: { item: S3Object; reason: string }[] = [];
      for (let i = 0; i < targets.length; i++) {
        const target = targets[i];
        if (activity && targets.length > 1) {
          activities.update(activity, { subtitle: `${i + 1} of ${targets.length} · ${target.name}` });
        }
        try {
          if (target.isFolder) await deleteFolder(provider, bucketName, target.key);
          else await deleteObject(provider, bucketName, target.key);
          deleted.push(target);
        } catch (error) {
          failed.push({ item: target, reason: describeS3Error(error, bucketName).reason });
        }
        if (activity && targets.length > 1) activities.update(activity, { progress: (i + 1) / targets.length });
      }
      await settle(folder);
      removeOps(ids);
      if (activity) activities.finish(activity);
      if (failed.length === 0) {
        toast.success(`${capitalizeFirst(describeItems(deleted))} deleted`);
      } else {
        toast.show({
          type: 'error',
          title: `Couldn’t delete ${describeItems(failed.map((f) => f.item))}`,
          message: sentence(
            deleted.length > 0 ? `${describeItems(deleted)} deleted. ${failed[0].reason}` : failed[0].reason
          ),
        });
      }
    },
    [addOps, removeOps, settle, activities, provider, bucketName, toast]
  );

  // -------------------------------------------------------------------------
  // Copy, copy path, paste
  // -------------------------------------------------------------------------

  const copyItems = useCallback(
    (targets: readonly S3Object[]) => {
      if (targets.length === 0) return;
      setClipboardData({
        item: targets[0],
        items: [...targets],
        sourceProvider: provider,
        sourceBucket: bucketName,
      });
      // The clipboard card under the header names the items: the toast only says what to do next.
      toast.show({
        type: 'success',
        title: targets.length === 1 ? 'Copied' : `${capitalizeFirst(describeItems(targets))} copied`,
        message: 'Open any folder or bucket and tap Paste.',
      });
    },
    [setClipboardData, provider, bucketName, toast]
  );

  const copyPaths = useCallback(
    async (keys: readonly string[]) => {
      const uris = keys.map((k) => toS3Uri(bucketName, k));
      try {
        await Clipboard.setStringAsync(uris.join('\n'));
        toast.show({
          type: 'success',
          title: uris.length === 1 ? 'Path copied' : `${uris.length} paths copied`,
          message: uris.length === 1 ? uris[0] : uris.slice(0, 2).join('\n') + (uris.length > 2 ? '\n…' : ''),
        });
      } catch {
        toast.error('Couldn’t copy the path to the clipboard.');
      }
    },
    [bucketName, toast]
  );

  const paste = useCallback(async () => {
    const data = clipboardData;
    const sources = clipboardItems(data);
    if (!data || sources.length === 0) return;
    const folder = pathRef.current;
    const crossBucket = data.sourceProvider.id !== provider.id || data.sourceBucket !== bucketName;
    if (!crossBucket) {
      const loop = sources.find((s) => s.isFolder && isSameOrInside(s.key, folder));
      if (loop) {
        toast.error(`Can’t paste “${loop.name}” inside itself.`);
        return;
      }
    }

    const taken = namesInFolder();
    const plan = sources.map((source) => {
      const name = uniqueName(source.name, taken, { isFolder: source.isFolder, style: 'copy' });
      taken.add(name);
      return { source, name, targetKey: childKey(folder, name, source.isFolder) };
    });
    const ids = addOps(
      plan.map(({ source, name, targetKey }) => ({
        type: 'add',
        folder,
        label: 'Copying…',
        item: {
          key: targetKey,
          name,
          isFolder: source.isFolder,
          size: source.size,
          lastModified: source.isFolder ? null : new Date(),
          fullPath: targetKey,
        },
      }))
    );
    const what = describeItems(sources);
    const long = sources.length > 1 || sources.some((s) => s.isFolder) || crossBucket;
    const activity = long
      ? activities.start({
          title: `Copying ${what}`,
          subtitle: `To “${folderName(folder) || bucketName}”${crossBucket ? ` from ${data.sourceBucket}` : ''}`,
          progress: sources.length > 1 ? 0 : undefined,
          icon: 'content-copy',
        })
      : null;

    const failed: { name: string; reason: string }[] = [];
    for (let i = 0; i < plan.length; i++) {
      const { source, name, targetKey } = plan[i];
      try {
        if (crossBucket) {
          const copy = source.isFolder ? copyFolderCrossBucket : copyFileCrossBucket;
          await copy(data.sourceProvider, data.sourceBucket, source.key, provider, bucketName, targetKey);
        } else if (source.isFolder) {
          await copyFolder(provider, bucketName, source.key, targetKey);
        } else {
          await copyFile(provider, bucketName, source.key, targetKey);
        }
      } catch (error) {
        failed.push({ name, reason: describeS3Error(error).reason });
      }
      if (activity && sources.length > 1) activities.update(activity, { progress: (i + 1) / plan.length });
    }
    await settle(folder);
    removeOps(ids);
    if (activity) activities.finish(activity);
    if (failed.length === 0) {
      toast.success(`Pasted ${what}`);
    } else {
      toast.show({
        type: 'error',
        title:
          failed.length === plan.length
            ? `Couldn’t paste ${what}`
            : `${failed.length} of ${plan.length} items not pasted`,
        message: sentence(`“${failed[0].name}”: ${failed[0].reason}`),
      });
    }
  }, [clipboardData, provider, bucketName, addOps, removeOps, settle, activities, toast]);

  // -------------------------------------------------------------------------
  // Upload
  // -------------------------------------------------------------------------

  const runUploads = useCallback(
    async (folder: string, plan: { source: UploadSource; name: string }[]) => {
      const ids = addOps(
        plan.map(({ source, name }) => {
          const key = childKey(folder, name, false);
          return {
            type: 'add',
            folder,
            label: 'Waiting…',
            item: { key, name, isFolder: false, size: source.size ?? 0, lastModified: new Date(), fullPath: key },
          } as NewPendingOp;
        })
      );
      const control = { cancelled: false };
      const total = plan.length;
      const sizes = plan.map((p) => p.source.size ?? 0);
      const totalBytes = sizes.every((s) => s > 0) ? sizes.reduce((a, b) => a + b, 0) : 0;
      const weight = (i: number) => (totalBytes > 0 ? sizes[i] / totalBytes : 1 / total);
      const activity = activities.start({
        title: `Uploading ${plural(total, 'file')}`,
        subtitle: total > 1 ? `${plan[0].name} · 1 of ${total}` : plan[0].name,
        progress: 0,
        icon: 'tray-arrow-up',
        onCancel: () => {
          control.cancelled = true;
          activities.update(activity, { title: 'Stopping after the current file…', onCancel: undefined });
        },
      });

      let done = 0;
      let doneWeight = 0;
      const failed: { source: UploadSource; name: string; reason: string }[] = [];
      for (let i = 0; i < plan.length; i++) {
        if (control.cancelled) break;
        const { source, name } = plan[i];
        const opId = ids[i];
        activities.update(activity, {
          subtitle: total > 1 ? `${name} · ${i + 1} of ${total}` : name,
          progress: doneWeight,
        });
        patchOp(opId, { label: 'Uploading…', progress: 0 });
        try {
          await uploadFile(provider, bucketName, childKey(folder, name, false), source.uri, (pct) => {
            const fraction = Math.max(0, Math.min(1, pct / 100));
            patchOp(opId, { label: `Uploading… ${Math.round(fraction * 100)}%`, progress: fraction });
            activities.update(activity, { progress: doneWeight + weight(i) * fraction });
          });
          done++;
          patchOp(opId, { settled: true });
        } catch (error) {
          failed.push({ source, name, reason: describeS3Error(error, bucketName).reason });
          removeOps([opId]);
        }
        doneWeight += weight(i);
      }

      await settle(folder);
      removeOps(ids);

      if (failed.length === 0 && !control.cancelled) {
        activities.finish(activity);
        toast.success(`${capitalizeFirst(plural(done, 'file'))} uploaded`);
        return;
      }
      if (failed.length === 0) {
        activities.finish(activity);
        toast.info(`Upload stopped. ${done} of ${plural(total, 'file')} uploaded.`);
        return;
      }
      const sameReason = failed.every((f) => f.reason === failed[0].reason);
      const names = failed.map((f) => `“${f.name}”`).join(', ');
      activities.fail(activity, {
        title:
          failed.length === 1 && total === 1
            ? `Couldn’t upload “${failed[0].name}”`
            : `${failed.length} of ${total} uploads failed`,
        subtitle:
          failed.length === 1
            ? total === 1
              ? sentence(failed[0].reason)
              : `“${failed[0].name}”: ${failed[0].reason}.`
            : sameReason
              ? `${sentence(failed[0].reason).replace(/\.$/, '')}: ${names}`
              : names,
        progress: undefined,
        action: {
          label: failed.length === 1 ? 'Try Again' : 'Retry Failed',
          onPress: () => {
            activities.finish(activity);
            runUploadsRef.current(
              folder,
              failed.map((f) => ({ source: f.source, name: f.name }))
            );
          },
        },
      });
    },
    [addOps, patchOp, removeOps, settle, activities, provider, bucketName, toast]
  );
  const runUploadsRef = useRef(runUploads);
  runUploadsRef.current = runUploads;

  const upload = useCallback(
    async (sources: readonly UploadSource[]) => {
      if (sources.length === 0) return;
      const folder = pathRef.current;
      const existingFiles = new Set(
        getItemsRef
          .current()
          .filter((i) => !i.isFolder)
          .map((i) => i.name)
      );
      const conflicts = sources.filter((s) => existingFiles.has(s.name));
      let replace = false;
      if (conflicts.length > 0) {
        const where = folderName(folder) || bucketName;
        replace = await dialog.confirm({
          title: conflicts.length === 1 ? `Replace “${conflicts[0].name}”?` : `Replace ${conflicts.length} items?`,
          message:
            conflicts.length === 1
              ? `An item with this name already exists in “${where}”. Replacing it overwrites it. Keep Both uploads it under a new name.`
              : `${conflicts.length} of these files already exist in “${where}”. Replacing overwrites them. Keep Both uploads them under new names.`,
          confirmLabel: 'Replace',
          cancelLabel: 'Keep Both',
          destructive: true,
        });
      }
      const taken = namesInFolder();
      const batch = new Set<string>();
      const plan = sources.map((source) => {
        const clash = batch.has(source.name) || (!replace && taken.has(source.name));
        const name = clash ? uniqueName(source.name, new Set([...taken, ...batch]), { style: 'number' }) : source.name;
        batch.add(name);
        return { source, name };
      });
      await runUploads(folder, plan);
    },
    [dialog, bucketName, runUploads]
  );

  return { pendingOps, createFolder, rename, remove, copyItems, copyPaths, paste, upload };
}

function capitalizeFirst(text: string) {
  // Keep a leading quote: “photo.jpg” stays as is.
  return text.length > 0 && /[a-z]/.test(text.charAt(0)) ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

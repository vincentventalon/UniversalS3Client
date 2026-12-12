import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { splitName } from './paths';
import type { UploadSource } from './useFileOperations';

/** Last path segment of a file:// URI (empty for data: / blob: URIs). */
function uriFileName(uri: string): string {
  if (!/^file:|^\//.test(uri)) return '';
  const last = uri.split('?')[0].split('/').pop() ?? '';
  try {
    return decodeURIComponent(last);
  } catch {
    return last;
  }
}

/**
 * Name for a photo from the library: the original name ("IMG_1234") with the
 * extension of the file actually exported (the picker may hand back a JPEG for a HEIC).
 */
export function photoName(
  asset: { uri: string; fileName?: string | null; mimeType?: string | null },
  index: number,
  now: Date = new Date()
): string {
  const original = asset.fileName ? splitName(asset.fileName) : { base: '', ext: '' };
  const exported = splitName(uriFileName(asset.uri));
  const mimeExt = asset.mimeType?.startsWith('image/') ? `.${asset.mimeType.slice(6).replace('jpeg', 'jpg')}` : '';
  const ext = exported.ext || original.ext || mimeExt || '.jpg';
  if (original.base) return `${original.base}${ext}`;
  const stamp = now.toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
  return `photo-${stamp}${index > 0 ? `-${index + 1}` : ''}${ext}`;
}

/** Files app picker (several files). Null when cancelled. */
export async function pickDocuments(): Promise<UploadSource[] | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true, multiple: true });
  if (result.canceled || !result.assets?.length) return null;
  return result.assets.map((a) => ({ uri: a.uri, name: a.name, size: a.size ?? null, mimeType: a.mimeType ?? null }));
}

/** Photo library picker (several images). Null when cancelled, 'denied' without permission. */
export async function pickPhotos(): Promise<UploadSource[] | 'denied' | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) return 'denied';
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: 'images',
    allowsEditing: false,
    quality: 1,
    allowsMultipleSelection: true,
  });
  if (result.canceled || !result.assets?.length) return null;
  const now = new Date();
  return result.assets.map((asset, i) => ({
    uri: asset.uri,
    name: photoName(asset, i, now),
    size: asset.fileSize ?? null,
    mimeType: asset.mimeType ?? null,
  }));
}

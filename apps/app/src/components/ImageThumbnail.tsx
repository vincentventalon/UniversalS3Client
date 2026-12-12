import React, { useEffect, useState } from 'react';
import { Image, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { getSignedObjectUrl } from '../services/s3Service';
import { S3Object, S3Provider } from '../types';
import { continuousCorners, FileIcon, layout, radius, useAppTheme } from '../ui';
import { isImageFile } from '../utils/fileUtils';

/** Images above this size keep their icon: a list of camera RAWs must not download gigabytes. */
export const MAX_THUMBNAIL_BYTES = 25 * 1024 * 1024;

const URL_TTL_SECONDS = 3600;
const REUSE_MARGIN_MS = 5 * 60 * 1000;

/**
 * Signed URLs are cached per object version: the same URL comes back while it is
 * valid, so the image cache hits when rows are recycled or a folder is reopened
 * (a fresh signature would be a new URL, hence a new download).
 */
const urlCache = new Map<string, { url: string; expires: number }>();
const inFlight = new Map<string, Promise<string>>();

function cacheKey(provider: S3Provider, bucketName: string, item: S3Object) {
  return `${provider.id}|${bucketName}|${item.key}|${item.lastModified ? item.lastModified.getTime() : ''}|${item.size}`;
}

function signedUrlFor(provider: S3Provider, bucketName: string, item: S3Object): Promise<string> {
  const key = cacheKey(provider, bucketName, item);
  const cached = urlCache.get(key);
  if (cached && cached.expires - REUSE_MARGIN_MS > Date.now()) return Promise.resolve(cached.url);
  const running = inFlight.get(key);
  if (running) return running;
  const promise = getSignedObjectUrl(provider, bucketName, item.key, URL_TTL_SECONDS)
    .then((url) => {
      urlCache.set(key, { url, expires: Date.now() + URL_TTL_SECONDS * 1000 });
      return url;
    })
    .finally(() => inFlight.delete(key));
  inFlight.set(key, promise);
  return promise;
}

function cachedUrl(provider: S3Provider, bucketName: string, item: S3Object): string | null {
  const cached = urlCache.get(cacheKey(provider, bucketName, item));
  return cached && cached.expires - REUSE_MARGIN_MS > Date.now() ? cached.url : null;
}

/** True when the object should be drawn as a thumbnail rather than an icon. */
export function hasThumbnail(item: S3Object): boolean {
  return !item.isFolder && isImageFile(item.name) && item.size <= MAX_THUMBNAIL_BYTES;
}

interface ImageThumbnailProps {
  item: S3Object;
  provider: S3Provider;
  bucketName: string;
  /** Side of the square in pt (list rows). Default: the file icon size (36). */
  size?: number;
  /** Fill the parent instead (grid tiles). `size` then only scales the fallback glyph. */
  fillContainer?: boolean;
  /** Default radius.sm for the square, 0 when filling. */
  borderRadius?: number;
  /** @deprecated Ignored: colours come from the theme. Kept for compatibility. */
  color?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Image preview loaded through a signed URL. Shows the file-kind icon while it
 * loads and if it fails (HEIC on the web, deleted object, no permission).
 */
export function ImageThumbnail({
  item,
  provider,
  bucketName,
  size = layout.fileIconSize,
  fillContainer = false,
  borderRadius,
  style,
}: ImageThumbnailProps) {
  const theme = useAppTheme();
  const [url, setUrl] = useState<string | null>(() => cachedUrl(provider, bucketName, item));
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    setFailed(false);
    setLoaded(false);
    const immediate = cachedUrl(provider, bucketName, item);
    setUrl(immediate);
    if (!immediate) {
      signedUrlFor(provider, bucketName, item).then(
        (signed) => mounted && setUrl(signed),
        () => mounted && setFailed(true)
      );
    }
    return () => {
      mounted = false;
    };
    // The object identity changes on every listing; its key and version are what matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provider, bucketName, item.key, item.lastModified?.getTime(), item.size]);

  const corner = borderRadius ?? (fillContainer ? 0 : radius.sm);
  const frame: ViewStyle = fillContainer
    ? { ...StyleSheet.absoluteFillObject, borderRadius: corner }
    : { width: size, height: size, borderRadius: corner };

  return (
    <View
      style={[styles.frame, frame, { backgroundColor: theme.colors.fileKind.image.bg }, continuousCorners, style]}
      aria-hidden
    >
      {!loaded ? (
        <View style={styles.center}>
          {fillContainer ? (
            <FileIcon name={item.name} size={Math.round(size * 0.4)} variant="glyph" />
          ) : (
            <FileIcon name={item.name} size={size} />
          )}
        </View>
      ) : null}
      {url && !failed ? (
        <Image
          source={{ uri: url }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          accessibilityIgnoresInvertColors
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    overflow: 'hidden',
  },
  center: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

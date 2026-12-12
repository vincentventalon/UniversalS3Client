import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ImageLoadEventData,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import type { S3Object, S3Provider } from '../../types';
import {
  Button,
  continuousCorners,
  FileIcon,
  Header,
  Icon,
  IconButton,
  makeStyles,
  radius,
  Screen,
  Skeleton,
  space,
  Text,
  useAppTheme,
} from '../../ui';
import { keepSpaces, Span } from './CodeView';
import { parseCsv } from './csv';
import { mergeSegments, splitLines } from './textSearch';
import { Language, tokenizerFor } from './tokenize';
import { useSignedUrl } from './useObjectProbe';
import type { ProbeState } from './useObjectProbe';

// ---------------------------------------------------------------------------
// Image
// ---------------------------------------------------------------------------

export interface ImagePreviewProps {
  provider: S3Provider;
  bucketName: string;
  object: S3Object;
  width: number;
  maxHeight: number;
  onOpen: () => void;
}

/** Image fitted to the column (aspect kept), with loading and failure states. Tap opens it full screen. */
export function ImagePreview({ provider, bucketName, object, width, maxHeight, onOpen }: ImagePreviewProps) {
  const s = useStyles();
  const theme = useAppTheme();
  const { url, error: urlError, reload } = useSignedUrl(provider, bucketName, object.key);
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [status, setStatus] = useState<'loading' | 'loaded' | 'failed'>('loading');

  const aspect = natural && natural.h > 0 ? natural.w / natural.h : 4 / 3;
  let w = width;
  let h = w / aspect;
  if (h > maxHeight) {
    h = maxHeight;
    w = h * aspect;
  }
  const failed = status === 'failed' || !!urlError;

  const onLoad = (e: NativeSyntheticEvent<ImageLoadEventData>) => {
    const source = (e.nativeEvent as Partial<ImageLoadEventData> | undefined)?.source;
    if (source && source.width > 0 && source.height > 0) {
      setNatural({ w: source.width, h: source.height });
    } else if (url) {
      Image.getSize(
        url,
        (iw, ih) => setNatural({ w: iw, h: ih }),
        () => undefined
      );
    }
    setStatus('loaded');
  };

  if (failed) {
    return (
      <View style={[s.card, s.fallback, { width }]}>
        <FileIcon name={object.name} size={64} />
        <Text variant="headline" align="center" style={s.fallbackTitle}>
          Couldn’t show a preview
        </Text>
        <Text variant="footnote" color="secondary" align="center">
          {/\.(heic|heif|svg|tiff?)$/i.test(object.name)
            ? 'This image format may not display here. Open it in the browser instead.'
            : 'The image didn’t load. Check your connection and try again.'}
        </Text>
        <Button
          title="Try Again"
          icon="refresh"
          variant="plain"
          size="small"
          onPress={() => {
            setStatus('loading');
            reload();
          }}
          style={s.fallbackButton}
        />
      </View>
    );
  }

  return (
    <Pressable
      onPress={onOpen}
      disabled={status !== 'loaded'}
      accessibilityRole="imagebutton"
      accessibilityLabel={`Preview of ${object.name}`}
      accessibilityHint="Opens the image full screen"
      style={({ pressed }) => [
        s.card,
        s.imageFrame,
        // Once the size is known the frame hugs the image (no letterbox bars).
        { width: natural ? Math.round(w) : width, height: Math.round(h), opacity: pressed ? 0.85 : 1 },
      ]}
    >
      {url ? (
        <Image
          source={{ uri: url }}
          style={{ width: Math.round(w), height: Math.round(h) }}
          resizeMode="contain"
          onLoad={onLoad}
          onError={() => setStatus('failed')}
          accessibilityIgnoresInvertColors
        />
      ) : null}
      {status === 'loading' ? (
        <View style={[StyleSheet.absoluteFill, s.center]}>
          <Skeleton width="100%" height={Math.round(h)} borderRadius={0} style={StyleSheet.absoluteFill} />
          <ActivityIndicator color={theme.colors.textSecondary} />
        </View>
      ) : null}
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Text excerpt
// ---------------------------------------------------------------------------

export interface ExcerptPreviewProps {
  probe: ProbeState;
  language: Language | 'csv';
  onOpen: () => void;
  onRetry: () => void;
  openLabel: string;
  /** Object size: 0 shows the empty state. */
  size: number;
  width: number;
}

const EXCERPT_LINES = 9;
const EXCERPT_LINES_SHORT = 6;

/** First lines of a text file (syntax-coloured) or the first rows of a CSV, tappable to open the viewer. */
export function ExcerptPreview({ probe, language, onOpen, onRetry, openLabel, size, width }: ExcerptPreviewProps) {
  const s = useStyles();
  const theme = useAppTheme();
  const c = theme.colors;
  const excerpt = probe.status === 'ready' ? (probe.excerpt ?? '') : '';
  const tokenizer = language === 'csv' ? undefined : tokenizerFor(language);
  const { height: windowHeight } = useWindowDimensions();
  const maxLines = windowHeight < 700 ? EXCERPT_LINES_SHORT : EXCERPT_LINES;
  const lines = useMemo(() => splitLines(excerpt).slice(0, maxLines), [excerpt, maxLines]);
  const csv = useMemo(() => (language === 'csv' && excerpt ? parseCsv(excerpt) : null), [language, excerpt]);

  let body: React.ReactNode;
  if (size === 0) {
    body = (
      <View style={s.emptyBody}>
        <Text variant="headline" align="center">
          Empty file
        </Text>
        <Text variant="footnote" color="secondary" align="center">
          It has no content yet.
        </Text>
      </View>
    );
  } else if (probe.status === 'loading') {
    body = (
      <View style={s.skeletonLines} aria-busy accessibilityLabel="Loading preview">
        {[0.9, 0.7, 0.8, 0.55, 0.75].map((f, i) => (
          <Skeleton key={i} width={`${f * 100}%`} height={12} />
        ))}
      </View>
    );
  } else if (probe.status === 'error') {
    return (
      <View style={[s.card, s.fallback, { width }]}>
        <Text variant="headline" align="center">
          {probe.error.title}
        </Text>
        <Text variant="footnote" color="secondary" align="center">
          {probe.error.message}
        </Text>
        <Button
          title="Try Again"
          icon="refresh"
          variant="plain"
          size="small"
          onPress={onRetry}
          style={s.fallbackButton}
        />
      </View>
    );
  } else if (csv && csv.headers.length > 0) {
    const cols = Math.min(csv.headers.length, width < 360 ? 3 : 4);
    const rows = csv.rows.slice(0, maxLines - 2);
    // Share the width by content length, so an id column doesn't squeeze the emails.
    const weights = csv.headers
      .slice(0, cols)
      .map((h, c) => Math.min(24, Math.max(3, h.length, ...rows.map((r) => (r[c] ?? '').length))));
    body = (
      <View>
        {[csv.headers, ...rows].map((row, r) => (
          <View
            key={r}
            style={[s.csvRow, r > 0 && { borderTopColor: c.separator, borderTopWidth: StyleSheet.hairlineWidth }]}
          >
            {row.slice(0, cols).map((cell, i) => (
              <Text
                key={i}
                variant={r === 0 ? 'caption1' : 'footnote'}
                weight={r === 0 ? 'semibold' : undefined}
                color={r === 0 ? 'secondary' : 'primary'}
                numberOfLines={1}
                style={[s.csvCell, { flex: weights[i] }]}
              >
                {cell || ' '}
              </Text>
            ))}
          </View>
        ))}
        {csv.headers.length > cols ? (
          <Text variant="caption1" color="secondary" style={s.more}>
            +{csv.headers.length - cols} more {csv.headers.length - cols === 1 ? 'column' : 'columns'}
          </Text>
        ) : null}
      </View>
    );
  } else {
    body = (
      <View>
        {lines.map((line, i) => {
          const segs = mergeSegments(line, tokenizer ? tokenizer(line) : [], []);
          return (
            <Text key={i} variant="caption1" mono numberOfLines={1} style={keepSpaces}>
              {segs.length === 0 ? ' ' : segs.map((seg, k) => <Span key={k} seg={seg} colors={c} />)}
            </Text>
          );
        })}
      </View>
    );
  }

  return (
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={openLabel}
      style={({ pressed }) => [s.card, s.excerpt, { width }, pressed && { backgroundColor: c.fillPressed }]}
    >
      <View style={s.excerptBody}>{body}</View>
      <View style={[s.excerptFooter, { borderTopColor: c.separator }]}>
        <Text variant="subhead" color="accent" weight="semibold">
          {openLabel}
        </Text>
        <Icon name="chevron-right" size={22} color="tertiary" />
      </View>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Icon (non-previewable kinds)
// ---------------------------------------------------------------------------

/** A dignified stand-in for files the app can't display: big tinted kind icon and its kind. */
export function IconPreview({ object, width }: { object: S3Object; width: number }) {
  const s = useStyles();
  return (
    <View style={[s.card, s.iconPreview, { width }]} aria-hidden>
      <FileIcon name={object.name} size={88} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Full-screen image
// ---------------------------------------------------------------------------

export function FullImageView({
  provider,
  bucketName,
  object,
  onBack,
  onShare,
}: {
  provider: S3Provider;
  bucketName: string;
  object: S3Object;
  onBack: () => void;
  onShare: () => void;
}) {
  const s = useStyles();
  const theme = useAppTheme();
  const { url } = useSignedUrl(provider, bucketName, object.key);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [loaded, setLoaded] = useState(false);
  return (
    <Screen
      background="base"
      padded={false}
      width="full"
      header={
        <Header
          title={object.name}
          titleMiddleEllipsis
          onBack={onBack}
          backLabel="Info"
          right={<IconButton icon="export-variant" accessibilityLabel="Share Link" onPress={onShare} />}
        />
      }
    >
      <View style={s.fill} onLayout={(e) => setBox(e.nativeEvent.layout)}>
        {url && box.width > 0 ? (
          <ScrollView
            style={s.fill}
            contentContainerStyle={{ width: box.width, height: box.height }}
            maximumZoomScale={5}
            minimumZoomScale={1}
            centerContent
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
            bouncesZoom
          >
            <Image
              source={{ uri: url }}
              style={{ width: box.width, height: box.height }}
              resizeMode="contain"
              onLoad={() => setLoaded(true)}
              accessibilityLabel={object.name}
              accessibilityIgnoresInvertColors
            />
          </ScrollView>
        ) : null}
        {!loaded ? (
          <View style={[StyleSheet.absoluteFill, s.center]} pointerEvents="none">
            <ActivityIndicator color={theme.colors.textSecondary} />
          </View>
        ) : null}
      </View>
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  fill: {
    flex: 1,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    alignSelf: 'center',
    backgroundColor: t.colors.surface,
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...continuousCorners,
  },
  imageFrame: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallback: {
    alignItems: 'center',
    paddingHorizontal: space.xxl,
    paddingVertical: space.xxl,
    gap: space.xs,
  },
  fallbackTitle: {
    marginTop: space.md,
  },
  fallbackButton: {
    marginTop: space.sm,
  },
  emptyBody: {
    alignItems: 'center',
    gap: space.xs,
    paddingVertical: space.md,
  },
  skeletonLines: {
    gap: space.sm + 2,
    paddingVertical: space.xs,
  },
  excerpt: {
    paddingTop: space.md,
  },
  excerptBody: {
    paddingHorizontal: space.lg,
    paddingBottom: space.md,
  },
  excerptFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingLeft: space.lg,
    paddingRight: space.md,
    minHeight: 44,
  },
  csvRow: {
    flexDirection: 'row',
    paddingVertical: space.xs + 1,
  },
  csvCell: {
    paddingRight: space.sm,
  },
  more: {
    marginTop: space.xs,
  },
  iconPreview: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: space.xxxl,
  },
}));

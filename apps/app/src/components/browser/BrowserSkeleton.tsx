import React from 'react';
import { View } from 'react-native';
import { getGridColumns, radius, Skeleton, SkeletonList, space, useScreenLayout } from '../../ui';
import type { ViewMode } from './types';

/** First-load placeholder with the geometry of the chosen view (no full-screen spinner). */
export function BrowserSkeleton({ viewMode, showNames }: { viewMode: ViewMode; showNames: boolean }) {
  const { contentWidth, gutter, windowHeight } = useScreenLayout();
  if (viewMode === 'list') {
    return (
      <View style={{ paddingTop: space.sm }}>
        {/* Rows are inset by space.lg: the search placeholder lines up with them. */}
        <View style={{ paddingHorizontal: space.lg, marginBottom: space.md }}>
          <Skeleton height={36} borderRadius={radius.md} />
        </View>
        <SkeletonList count={Math.max(6, Math.ceil(windowHeight / 60))} />
      </View>
    );
  }
  const gap = viewMode === 'grid' ? space.md : space.sm;
  const width = contentWidth - gutter * 2;
  const { columns, itemWidth } = getGridColumns(width, viewMode === 'grid' ? 130 : 88, gap);
  const rows = Math.max(2, Math.ceil(windowHeight / (itemWidth + (showNames ? 44 : gap))));
  return (
    <View style={{ paddingHorizontal: gutter, paddingTop: space.sm }} accessible accessibilityLabel="Loading" aria-busy>
      <Skeleton height={36} borderRadius={radius.md} style={{ marginBottom: space.md }} />
      {Array.from({ length: rows }, (_, r) => (
        <View key={r} style={{ flexDirection: 'row', gap, marginBottom: showNames ? space.sm : gap }}>
          {Array.from({ length: columns }, (_, c) => (
            <View key={c} style={{ width: itemWidth }}>
              <Skeleton width={itemWidth} height={itemWidth} borderRadius={radius.lg} />
              {showNames ? (
                <Skeleton width="70%" height={10} style={{ marginTop: space.sm, marginBottom: 22 }} />
              ) : null}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

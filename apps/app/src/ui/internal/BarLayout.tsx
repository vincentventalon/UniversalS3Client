import React, { ReactNode, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { layout, space } from '../../theme';
import { Text } from '../Text';

const ESTIMATED_SIDE = 72;

/**
 * Bar with left / right slots and a title that stays optically centred: the
 * title is overlaid and inset by the wider side (measured), so long side
 * content never collides with it.
 */
export function BarLayout({
  left,
  right,
  title,
  subtitle,
  minHeight = layout.headerHeight,
  titleMiddleEllipsis = false,
}: {
  left?: ReactNode;
  right?: ReactNode;
  title?: string;
  subtitle?: string;
  minHeight?: number;
  /** Truncate the title in the middle (file names keep their extension). Tail on web. */
  titleMiddleEllipsis?: boolean;
}) {
  const [leftWidth, setLeftWidth] = useState(ESTIMATED_SIDE);
  const [rightWidth, setRightWidth] = useState(ESTIMATED_SIDE);
  const measure = (setter: (w: number) => void) => (e: LayoutChangeEvent) =>
    setter(Math.ceil(e.nativeEvent.layout.width));
  const inset = Math.max(leftWidth, rightWidth) + space.xs;

  return (
    <View style={[styles.bar, { minHeight }]}>
      <View style={styles.left} onLayout={measure(setLeftWidth)}>
        {left}
      </View>
      <View style={styles.spacer} />
      <View style={styles.right} onLayout={measure(setRightWidth)}>
        {right}
      </View>
      {title ? (
        <View style={[styles.titleWrap, { paddingHorizontal: inset }]}>
          <Text
            variant="headline"
            numberOfLines={1}
            ellipsizeMode={titleMiddleEllipsis ? 'middle' : 'tail'}
            align="center"
            accessibilityRole="header"
            maxFontSizeMultiplier={1.4}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text variant="caption1" color="secondary" numberOfLines={1} align="center" maxFontSizeMultiplier={1.4}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.xs,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: '45%',
  },
  spacer: {
    flex: 1,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    maxWidth: '50%',
  },
  titleWrap: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    pointerEvents: 'none',
  },
});

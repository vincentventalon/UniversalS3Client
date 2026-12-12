import React, { Fragment, useRef } from 'react';
import { Pressable, ScrollView, StyleProp, View, ViewStyle } from 'react-native';
import { space } from '../theme';
import { Icon } from './Icon';
import { Text } from './Text';

export interface BreadcrumbsProps {
  /** Path segments from root to current, e.g. [{ key: '', label: 'my-bucket' }, { key: 'photos/', label: 'photos' }]. */
  segments: { key: string; label: string }[];
  /** Called with the segment index; never called for the last (current) segment. */
  onPress: (index: number) => void;
  /** Caps each segment's width (long names get an ellipsis) so one long name can't hide the rest of the path. */
  maxSegmentWidth?: number;
  style?: StyleProp<ViewStyle>;
}

/** Horizontal path bar; scrolls to keep the current folder visible. Good under a Header on wide screens. */
export function Breadcrumbs({ segments, onPress, maxSegmentWidth, style }: BreadcrumbsProps) {
  const ref = useRef<ScrollView>(null);
  return (
    <ScrollView
      ref={ref}
      horizontal
      showsHorizontalScrollIndicator={false}
      onContentSizeChange={() => ref.current?.scrollToEnd({ animated: false })}
      style={style}
      contentContainerStyle={{ alignItems: 'center', minHeight: 36 }}
      accessibilityRole="toolbar"
      accessibilityLabel="Path"
    >
      {segments.map((segment, index) => {
        const last = index === segments.length - 1;
        return (
          <Fragment key={`${index}-${segment.key}`}>
            {index > 0 ? (
              <View style={{ marginHorizontal: space.xxs }}>
                <Icon name="chevron-right" size={16} color="tertiary" />
              </View>
            ) : null}
            {last ? (
              <Text
                variant="subhead"
                weight="semibold"
                numberOfLines={1}
                ellipsizeMode={maxSegmentWidth ? 'middle' : undefined}
                accessibilityLabel={`${segment.label}, current folder`}
                style={{ paddingVertical: space.sm, maxWidth: maxSegmentWidth }}
              >
                {segment.label}
              </Text>
            ) : (
              <Pressable
                onPress={() => onPress(index)}
                accessibilityRole="button"
                accessibilityLabel={`Go to ${segment.label}`}
                hitSlop={{ top: 4, bottom: 4 }}
                style={({ pressed }) => ({ opacity: pressed ? 0.4 : 1, paddingVertical: space.sm })}
              >
                <Text
                  variant="subhead"
                  color="accent"
                  numberOfLines={1}
                  ellipsizeMode={maxSegmentWidth ? 'middle' : undefined}
                  style={{ maxWidth: maxSegmentWidth }}
                >
                  {segment.label}
                </Text>
              </Pressable>
            )}
          </Fragment>
        );
      })}
    </ScrollView>
  );
}

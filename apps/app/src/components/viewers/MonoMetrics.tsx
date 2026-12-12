import React, { useCallback, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { Text, typography } from '../../ui';

export interface MonoMetrics {
  /** Width of one monospaced character at the current Dynamic Type size. */
  charWidth: number;
  /** Height of one line. */
  lineHeight: number;
}

const SAMPLE = 'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM'; // 40 chars

/**
 * Measures the monospaced footnote font once rendered (font scaling included),
 * so code views can size gutters, no-wrap widths and fixed row heights.
 */
export function useMonoMetrics(): [MonoMetrics, React.ReactElement] {
  const [metrics, setMetrics] = useState<MonoMetrics>({
    charWidth: 7.8,
    lineHeight: typography.footnote.lineHeight,
  });
  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setMetrics((m) => {
        const next = { charWidth: width / SAMPLE.length, lineHeight: height };
        return Math.abs(m.charWidth - next.charWidth) < 0.01 && Math.abs(m.lineHeight - next.lineHeight) < 0.5
          ? m
          : next;
      });
    }
  }, []);
  const probe = (
    <View style={styles.probe} pointerEvents="none" aria-hidden>
      <Text variant="footnote" mono numberOfLines={1} onLayout={onLayout} style={styles.text}>
        {SAMPLE}
      </Text>
    </View>
  );
  return [metrics, probe];
}

const styles = StyleSheet.create({
  probe: {
    position: 'absolute',
    opacity: 0,
    left: 0,
    top: 0,
    width: 4000,
  },
  text: {
    alignSelf: 'flex-start',
  },
});

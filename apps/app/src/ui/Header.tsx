import React, { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { layout, makeStyles, space } from '../theme';
import { Icon } from './Icon';
import { BarLayout } from './internal/BarLayout';
import { useScreenLayout } from './layout';
import { Text } from './Text';

export interface HeaderProps {
  title?: string;
  /** Second line under the title (standard) or under the large title. */
  subtitle?: string;
  /** Shows a "‹ Back" button on the left. */
  onBack?: () => void;
  /** Label next to the back chevron: the previous screen's title. Default 'Back'. */
  backLabel?: string;
  /** Custom left content (replaces the back button), e.g. <HeaderButton title="Cancel" />. */
  left?: ReactNode;
  /** Right actions: <IconButton>s or a <HeaderButton>. Keep to 1–3. */
  right?: ReactNode;
  /** Large-title variant (home screen): actions row, then a 34pt bold title. */
  large?: boolean;
  /** Hairline under the header. Default true for standard, false for large. */
  bordered?: boolean;
  /** Accessory under the title: SearchBar, SegmentedControl, Breadcrumbs. */
  children?: ReactNode;
  /** Truncate a long title in the middle ("report-fi…-v2.pdf"), for file names. Tail on web. */
  titleMiddleEllipsis?: boolean;
}

/** Navigation header. Pass it to `<Screen header={…}>`; it aligns with the screen column. */
export function Header({
  title,
  subtitle,
  onBack,
  backLabel,
  left,
  right,
  large = false,
  bordered,
  children,
  titleMiddleEllipsis = false,
}: HeaderProps) {
  const styles = useStyles();
  const { gutter, maxWidth } = useScreenLayout();
  const showBorder = bordered ?? !large;

  const leftNode =
    left ??
    (onBack ? (
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel={backLabel ? `Back to ${backLabel}` : 'Back'}
        hitSlop={{ top: 4, bottom: 4, left: 8, right: 4 }}
        style={({ pressed }) => [styles.back, { opacity: pressed ? 0.4 : 1 }]}
      >
        <Icon name="chevron-left" size={32} color="accent" style={styles.backChevron} />
        <Text variant="body" color="accent" numberOfLines={1} maxFontSizeMultiplier={1.4} style={styles.backLabel}>
          {backLabel ?? 'Back'}
        </Text>
      </Pressable>
    ) : null);

  return (
    <View style={[styles.container, showBorder && styles.border]}>
      <View style={[styles.column, { maxWidth: Number.isFinite(maxWidth) ? maxWidth : undefined }]}>
        <BarLayout
          left={leftNode}
          right={right}
          title={large ? undefined : title}
          subtitle={large ? undefined : subtitle}
          titleMiddleEllipsis={titleMiddleEllipsis}
        />
        {large && title ? (
          <View style={[styles.largeBlock, { paddingHorizontal: gutter }]}>
            <Text variant="largeTitle" accessibilityRole="header" numberOfLines={2}>
              {title}
            </Text>
            {subtitle ? (
              <Text variant="subhead" color="secondary" numberOfLines={2}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        ) : null}
        {children ? <View style={[styles.accessory, { paddingHorizontal: gutter }]}>{children}</View> : null}
      </View>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  container: {
    width: '100%',
  },
  border: {
    borderBottomWidth: layout.hairline,
    borderBottomColor: t.colors.separator,
  },
  column: {
    width: '100%',
    alignSelf: 'center',
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: layout.minTouchTarget,
    paddingRight: space.sm,
    flexShrink: 1,
  },
  backChevron: {
    marginRight: -4,
  },
  backLabel: {
    flexShrink: 1,
  },
  largeBlock: {
    paddingTop: space.xs,
    paddingBottom: space.sm,
  },
  accessory: {
    paddingBottom: space.sm,
  },
}));

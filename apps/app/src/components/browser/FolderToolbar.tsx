import React from 'react';
import { Pressable, View } from 'react-native';
import { hitSlopFor, Icon, makeStyles, SearchBar, SegmentedControl, space, Text, useScreenLayout } from '../../ui';
import { describeDirection, SORT_LABELS } from './sortFilter';
import type { SortOrder, ViewMode } from './types';

interface FolderToolbarProps {
  query: string;
  onQueryChange: (q: string) => void;
  searchPlaceholder: string;
  /** "14 items · 2.1 MB", "3 of 14 items". */
  summary: string;
  /** Shorter form for narrow screens ("14 items"). */
  compactSummary?: string;
  sort: SortOrder;
  onSortPress: () => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  /** Gutter to apply (the list is full-bleed, the grid already pads its content). */
  horizontalPadding: number;
}

const VIEW_OPTIONS = [
  { value: 'list', icon: 'format-list-bulleted', accessibilityLabel: 'List' },
  { value: 'grid', icon: 'view-grid-outline', accessibilityLabel: 'Large icons' },
  { value: 'gridSmall', icon: 'view-module-outline', accessibilityLabel: 'Small icons' },
] as const;

/** Top of the folder content: search field, then item count · sort · view switch on one line. Scrolls away. */
export function FolderToolbar({
  query,
  onQueryChange,
  searchPlaceholder,
  summary,
  compactSummary,
  sort,
  onSortPress,
  viewMode,
  onViewModeChange,
  horizontalPadding,
}: FolderToolbarProps) {
  const s = useStyles();
  const { windowWidth } = useScreenLayout();
  const narrow = windowWidth < 360;
  return (
    <View style={[s.wrap, { paddingHorizontal: horizontalPadding }]}>
      <SearchBar
        value={query}
        onChangeText={onQueryChange}
        placeholder={searchPlaceholder}
        onCancel={() => onQueryChange('')}
        testID="folder-search"
      />
      <View style={s.line}>
        <Text variant="footnote" color="secondary" numberOfLines={1} tabular style={s.summary}>
          {narrow && compactSummary ? compactSummary : summary}
        </Text>
        <Pressable
          onPress={onSortPress}
          hitSlop={hitSlopFor(28)}
          accessibilityRole="button"
          accessibilityLabel={`Sort by ${SORT_LABELS[sort.key].toLowerCase()}, ${describeDirection(sort).toLowerCase()}`}
          accessibilityHint="Changes the sort order"
          style={({ pressed }) => [s.sort, { opacity: pressed ? 0.4 : 1 }]}
          testID="sort-button"
        >
          <Text variant="footnote" weight="medium" color="accent" maxFontSizeMultiplier={1.4}>
            {SORT_LABELS[sort.key]}
          </Text>
          <Icon name={sort.ascending ? 'arrow-up' : 'arrow-down'} size={14} color="accent" style={s.sortIcon} />
        </Pressable>
        <SegmentedControl<ViewMode>
          options={VIEW_OPTIONS}
          value={viewMode}
          onChange={onViewModeChange}
          style={s.segments}
          testID="view-mode"
        />
      </View>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  wrap: {
    paddingTop: space.sm,
    paddingBottom: space.sm,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: space.sm,
    minHeight: 32,
  },
  summary: {
    flex: 1,
    marginRight: space.sm,
  },
  sort: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.xs,
    minHeight: 28,
    marginRight: space.sm,
  },
  sortIcon: {
    marginLeft: space.xxs,
  },
  segments: {
    width: 114,
  },
}));

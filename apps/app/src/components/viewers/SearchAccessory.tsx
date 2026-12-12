import React from 'react';
import { View } from 'react-native';
import { IconButton, makeStyles, SearchBar, space, Text } from '../../ui';

export interface SearchAccessoryProps {
  query: string;
  onChangeQuery: (q: string) => void;
  /** Closing is done from the header's find button (kept for callers). */
  onClose?: () => void;
  /** Number of matches (or of filtered rows). */
  total: number;
  /** Index of the current match; omit for filter-style search (CSV). */
  current?: number;
  onNext?: () => void;
  onPrevious?: () => void;
  /** The count was capped. */
  capped?: boolean;
  placeholder?: string;
  /** Label when the search filters ("12 rows"). */
  filterLabel?: string;
}

/** Find bar under a viewer header: field, "3 of 17", previous / next. */
export function SearchAccessory({
  query,
  onChangeQuery,
  total,
  current,
  onNext,
  onPrevious,
  capped = false,
  placeholder = 'Find',
  filterLabel,
}: SearchAccessoryProps) {
  const s = useStyles();
  const navigable = current !== undefined;
  let label = '';
  if (query.trim()) {
    if (filterLabel !== undefined) label = filterLabel;
    else if (total === 0) label = 'No matches';
    else label = `${(current ?? 0) + 1} of ${total}${capped ? '+' : ''}`;
  }
  return (
    <View style={s.row}>
      <SearchBar
        value={query}
        onChangeText={onChangeQuery}
        placeholder={placeholder}
        autoFocus
        onSubmit={onNext}
        style={s.field}
        accessibilityLabel={placeholder}
      />
      {label ? (
        <Text
          variant="footnote"
          color="secondary"
          tabular
          numberOfLines={1}
          maxFontSizeMultiplier={1.3}
          style={s.count}
          accessibilityLiveRegion="polite"
        >
          {label}
        </Text>
      ) : null}
      {navigable && query.trim() ? (
        <>
          <IconButton
            icon="chevron-up"
            size="small"
            accessibilityLabel="Previous match"
            disabled={total === 0}
            onPress={onPrevious}
          />
          <IconButton
            icon="chevron-down"
            size="small"
            accessibilityLabel="Next match"
            disabled={total === 0}
            onPress={onNext}
          />
        </>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
  },
  field: {
    flex: 1,
  },
  count: {
    marginLeft: space.xs,
    flexShrink: 0,
  },
}));

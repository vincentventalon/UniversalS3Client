import React, { ReactNode, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleProp, View, ViewStyle } from 'react-native';
import { continuousCorners, makeStyles, radius, space, useAppTheme } from '../theme';
import { HeaderButton } from './Button';
import { Icon, IconName } from './Icon';
import { FieldLabel, FieldMessage, useFieldStyles } from './internal/Field';
import { Row, Section } from './List';
import { SearchBar } from './SearchBar';
import { Sheet } from './Sheet';
import { EmptyState } from './States';
import { Text } from './Text';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  /** Second line in the option list (e.g. a region's city). */
  description?: string;
  icon?: IconName;
  /** Custom leading node in the option list (e.g. a brand tile). Takes precedence over `icon`. */
  leading?: ReactNode;
  disabled?: boolean;
}

function normalize(s: string) {
  const lower = s.toLowerCase();
  return typeof lower.normalize === 'function' ? lower.normalize('NFD').replace(/[̀-ͯ]/g, '') : lower;
}

export function filterOptions<T extends string>(options: readonly SelectOption<T>[], query: string) {
  const q = normalize(query.trim());
  if (!q) return options;
  return options.filter((o) => normalize(`${o.label} ${o.value} ${o.description ?? ''}`).includes(q));
}

// ---------------------------------------------------------------------------
// OptionSheet
// ---------------------------------------------------------------------------

export interface OptionSheetProps<T extends string> {
  visible: boolean;
  onDismiss: () => void;
  title: string;
  options: readonly SelectOption<T>[];
  value: T | null | undefined;
  /** Called with the chosen value; the sheet then dismisses itself via onDismiss. */
  onSelect: (value: T) => void;
  /** Show a search field. Default: more than 8 options. */
  searchable?: boolean;
  searchPlaceholder?: string;
  onClosed?: () => void;
  testID?: string;
}

/** Sheet listing options with a checkmark on the current one; searchable for long lists. */
export function OptionSheet<T extends string>({
  visible,
  onDismiss,
  title,
  options,
  value,
  onSelect,
  searchable,
  searchPlaceholder = 'Search',
  onClosed,
  testID,
}: OptionSheetProps<T>) {
  const s = useOptionStyles();
  const [query, setQuery] = useState('');
  const long = options.length > 8;
  const withSearch = searchable ?? long;
  const filtered = useMemo(() => filterOptions(options, query), [options, query]);

  const choose = (option: SelectOption<T>) => {
    onSelect(option.value);
    onDismiss();
  };

  const renderRow = (option: SelectOption<T>, index: number) => (
    <Row
      key={option.value}
      title={option.label}
      subtitle={option.description}
      icon={option.icon}
      leading={option.leading}
      disabled={option.disabled}
      accessory={option.value === value ? 'checkmark' : 'none'}
      separator={index > 0}
      onPress={() => choose(option)}
      accessibilityLabel={[option.label, option.description, option.value === value ? 'selected' : undefined]
        .filter(Boolean)
        .join(', ')}
    />
  );

  return (
    <Sheet
      visible={visible}
      onDismiss={onDismiss}
      onClosed={() => {
        setQuery('');
        onClosed?.();
      }}
      title={title}
      headerRight={<HeaderButton title="Done" emphasized onPress={onDismiss} />}
      size={long ? 'large' : 'auto'}
      scrollable={!long}
      padded={!long}
      testID={testID}
    >
      {long ? (
        <View style={s.fill}>
          {withSearch ? (
            <SearchBar value={query} onChangeText={setQuery} placeholder={searchPlaceholder} style={s.search} />
          ) : null}
          <FlatList
            data={filtered as SelectOption<T>[]}
            keyExtractor={(o) => o.value}
            renderItem={({ item, index }) => renderRow(item, index)}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            style={s.fill}
            contentContainerStyle={s.listCard}
            ListEmptyComponent={
              <EmptyState icon="magnify" title="No results" message={`Nothing matches “${query}”.`} fill={false} />
            }
          />
        </View>
      ) : (
        <>
          {withSearch ? (
            <SearchBar value={query} onChangeText={setQuery} placeholder={searchPlaceholder} style={s.searchInline} />
          ) : null}
          {filtered.length > 0 ? (
            <Section>{filtered.map((o, i) => renderRow(o, i))}</Section>
          ) : (
            <EmptyState icon="magnify" title="No results" message={`Nothing matches “${query}”.`} fill={false} />
          )}
        </>
      )}
    </Sheet>
  );
}

const useOptionStyles = makeStyles((t) => ({
  fill: {
    flex: 1,
  },
  search: {
    marginHorizontal: space.lg,
    marginBottom: space.md,
  },
  searchInline: {
    marginBottom: space.md,
  },
  listCard: {
    marginHorizontal: space.lg,
    marginBottom: space.lg,
    backgroundColor: t.colors.surface,
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...continuousCorners,
  },
}));

// ---------------------------------------------------------------------------
// SelectField
// ---------------------------------------------------------------------------

export interface SelectFieldProps<T extends string> {
  label?: string;
  value: T | null | undefined;
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
  /** Shown when nothing is selected. Default 'Select…'. */
  placeholder?: string;
  helper?: string;
  error?: string | null;
  disabled?: boolean;
  /** Title of the option sheet. Default: the label. */
  sheetTitle?: string;
  /** Default: more than 8 options. */
  searchable?: boolean;
  searchPlaceholder?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Form field that opens an OptionSheet (provider, region…). Same chrome as TextField. */
export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
  placeholder = 'Select…',
  helper,
  error,
  disabled = false,
  sheetTitle,
  searchable,
  searchPlaceholder,
  style,
  testID,
}: SelectFieldProps<T>) {
  const theme = useAppTheme();
  const f = useFieldStyles();
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <View style={[f.container, style]}>
      <FieldLabel label={label} />
      <Pressable
        onPress={() => setOpen(true)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`${label ?? 'Select'}, ${selected?.label ?? placeholder}`}
        accessibilityHint="Opens a list of options"
        aria-disabled={disabled}
        aria-expanded={open}
        testID={testID}
        style={({ pressed }) => [
          f.box,
          !!error && f.boxError,
          disabled && f.boxDisabled,
          pressed && { backgroundColor: theme.colors.fillPressed },
        ]}
      >
        {selected?.icon ? (
          <Icon name={selected.icon} size={20} color="secondary" style={{ marginRight: space.sm }} />
        ) : null}
        <Text
          variant="body"
          color={selected ? (disabled ? 'secondary' : 'primary') : 'tertiary'}
          numberOfLines={1}
          style={{ flex: 1, paddingVertical: space.sm + 2 }}
        >
          {selected?.label ?? placeholder}
        </Text>
        <Icon name="unfold-more-horizontal" size={20} color="tertiary" style={{ marginHorizontal: space.xs }} />
      </Pressable>
      <FieldMessage error={error} helper={helper} />
      <OptionSheet
        visible={open}
        onDismiss={() => setOpen(false)}
        title={sheetTitle ?? label ?? 'Select'}
        options={options}
        value={value}
        onSelect={onChange}
        searchable={searchable}
        searchPlaceholder={searchPlaceholder}
      />
    </View>
  );
}

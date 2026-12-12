import React, {
  Children,
  createContext,
  Fragment,
  isValidElement,
  ReactElement,
  ReactNode,
  useContext,
  useState,
} from 'react';
import { AccessibilityActionEvent, AccessibilityActionInfo, Pressable, StyleProp, View, ViewStyle } from 'react-native';
import { continuousCorners, layout, makeStyles, radius, space, useAppTheme } from '../theme';
import { Icon, IconName, IconTile, Tone } from './Icon';
import { Text } from './Text';

// ---------------------------------------------------------------------------
// Section
// ---------------------------------------------------------------------------

interface SectionItemInfo {
  isFirst: boolean;
}
const SectionItemContext = createContext<SectionItemInfo>({ isFirst: false });
const FIRST: SectionItemInfo = { isFirst: true };
const REST: SectionItemInfo = { isFirst: false };

function flatten(children: ReactNode, prefix = ''): { key: string; element: ReactElement }[] {
  const out: { key: string; element: ReactElement }[] = [];
  Children.toArray(children).forEach((child) => {
    if (!isValidElement(child)) return;
    const key = prefix + String(child.key);
    if (child.type === Fragment) {
      out.push(...flatten((child.props as { children?: ReactNode }).children, `${key}/`));
    } else {
      out.push({ key, element: child });
    }
  });
  return out;
}

export interface SectionProps {
  /** Small uppercase header above the card. */
  title?: string;
  /** Explanatory text under the card (string), or any node. */
  footer?: ReactNode;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Inset grouped card (iOS Settings / Files style). Rows inside get hairline
 * separators automatically (none above the first). Any other child is allowed;
 * wrap free content in `<Card>`-like padding yourself or use `<Card>`.
 */
export function Section({ title, footer, children, style, testID }: SectionProps) {
  const styles = useSectionStyles();
  const items = flatten(children);
  return (
    <View style={[styles.section, style]} testID={testID}>
      {title ? (
        <Text variant="footnote" color="secondary" style={styles.header} accessibilityRole="header" numberOfLines={2}>
          {title}
        </Text>
      ) : null}
      <View style={styles.card}>
        {items.map(({ key, element }, index) => (
          <SectionItemContext.Provider key={key} value={index === 0 ? FIRST : REST}>
            {element}
          </SectionItemContext.Provider>
        ))}
      </View>
      {footer ? (
        typeof footer === 'string' ? (
          <Text variant="footnote" color="secondary" style={styles.footer}>
            {footer}
          </Text>
        ) : (
          <View style={styles.footer}>{footer}</View>
        )
      ) : null}
    </View>
  );
}

const useSectionStyles = makeStyles((t) => ({
  section: {
    marginBottom: space.xxl,
  },
  header: {
    textTransform: 'uppercase',
    paddingHorizontal: space.lg,
    marginBottom: space.xs + 2,
  },
  card: {
    backgroundColor: t.colors.surface,
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...continuousCorners,
  },
  footer: {
    paddingHorizontal: space.lg,
    marginTop: space.xs + 2,
  },
}));

/** Rounded surface for free-form content (not rows). Padded by default. */
export function Card({
  children,
  padded = true,
  style,
  testID,
}: {
  children: ReactNode;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const styles = useSectionStyles();
  return (
    <View style={[styles.card, padded && { padding: space.lg }, style]} testID={testID}>
      {children}
    </View>
  );
}

/** Hairline separator. `inset` = left margin in pt. */
export function Divider({ inset = 0, style }: { inset?: number; style?: StyleProp<ViewStyle> }) {
  const theme = useAppTheme();
  return (
    <View
      style={[{ height: layout.hairline, backgroundColor: theme.colors.separator, marginLeft: inset }, style]}
      aria-hidden
    />
  );
}

// ---------------------------------------------------------------------------
// Selection indicator
// ---------------------------------------------------------------------------

export interface SelectionIndicatorProps {
  selected: boolean;
  /** Default 22. */
  size?: number;
  /** 'overlay' draws a dimmed backdrop so it stays visible over thumbnails. */
  variant?: 'default' | 'overlay';
  style?: StyleProp<ViewStyle>;
}

/** Multi-select circle (empty / check). Decorative: the row or tile carries the state. */
export function SelectionIndicator({ selected, size = 22, variant = 'default', style }: SelectionIndicatorProps) {
  const theme = useAppTheme();
  const c = theme.colors;
  const overlay = variant === 'overlay';
  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: selected ? c.onAccent : overlay ? c.overlay : 'transparent',
        },
        style,
      ]}
      aria-hidden
    >
      <Icon
        name={selected ? 'check-circle' : 'checkbox-blank-circle-outline'}
        size={size + 2}
        color={selected ? c.accentFill : overlay ? c.onAccent : c.textTertiary}
      />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Row
// ---------------------------------------------------------------------------

export type RowAccessory = 'none' | 'chevron' | 'checkmark' | 'info';

export interface RowProps {
  title: string;
  subtitle?: string;
  /** Trailing secondary text (Settings "value" style), e.g. a region or a size. */
  value?: string;
  /** Leading tinted icon tile. Ignored when `leading` is given. */
  icon?: IconName;
  /** Tone of the `icon` tile. Default 'accent' ('destructive' when the row is destructive). */
  iconTone?: Tone;
  /** Custom leading node (FileIcon, thumbnail…). */
  leading?: ReactNode;
  /** Custom trailing node (Switch, Badge, IconButton…), placed before the accessory. */
  trailing?: ReactNode;
  /** Default 'none'. Use 'chevron' for rows that navigate. */
  accessory?: RowAccessory;
  onPress?: () => void;
  onLongPress?: () => void;
  disabled?: boolean;
  /** Red title (and icon). For "Delete Connection" style rows. */
  destructive?: boolean;
  /** Shows the multi-select circle before the leading node. */
  selectable?: boolean;
  /** Selected state: filled circle when selectable, highlighted background. */
  selected?: boolean;
  /** Middle-truncate the title (file names: "IMG_20…_0042.jpg"). */
  middleEllipsis?: boolean;
  titleLines?: number;
  subtitleLines?: number;
  /** Monospaced subtitle (keys, paths, endpoints). */
  subtitleMono?: boolean;
  /** Hairline above the row. Auto in a Section (none on the first row); default true elsewhere. */
  separator?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  /** VoiceOver actions (e.g. [{ name: 'activate' }, { name: 'more', label: 'More actions' }]). */
  accessibilityActions?: readonly AccessibilityActionInfo[];
  onAccessibilityAction?: (event: AccessibilityActionEvent) => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * A list row: inside a Section (grouped card) or directly in a FlatList (plain
 * list on bgBase). Minimum height 44pt; grows with Dynamic Type.
 */
export function Row({
  title,
  subtitle,
  value,
  icon,
  iconTone,
  leading,
  trailing,
  accessory = 'none',
  onPress,
  onLongPress,
  disabled = false,
  destructive = false,
  selectable = false,
  selected = false,
  middleEllipsis = false,
  titleLines = 1,
  subtitleLines = 1,
  subtitleMono = false,
  separator,
  accessibilityLabel,
  accessibilityHint,
  accessibilityActions,
  onAccessibilityAction,
  style,
  testID,
}: RowProps) {
  const theme = useAppTheme();
  const styles = useRowStyles();
  const { isFirst } = useContext(SectionItemContext);
  const [hovered, setHovered] = useState(false);
  const showSeparator = separator ?? !isFirst;
  const interactive = !!(onPress || onLongPress);

  const leadingNode =
    leading ?? (icon ? <IconTile icon={icon} tone={iconTone ?? (destructive ? 'destructive' : 'accent')} /> : null);

  const label = accessibilityLabel ?? [title, subtitle, value].filter(Boolean).join(', ');

  const body = (
    <>
      {selectable ? (
        <View style={styles.leading}>
          <SelectionIndicator selected={selected} />
        </View>
      ) : null}
      {leadingNode ? <View style={styles.leading}>{leadingNode}</View> : null}
      <View style={styles.body}>
        {showSeparator ? <View style={styles.separator} /> : null}
        <View style={styles.texts}>
          <Text
            variant="body"
            color={destructive ? 'destructive' : 'primary'}
            numberOfLines={titleLines}
            ellipsizeMode={middleEllipsis ? 'middle' : 'tail'}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              variant="footnote"
              color="secondary"
              mono={subtitleMono}
              numberOfLines={subtitleLines}
              style={styles.subtitle}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
        {value ? (
          <Text variant="body" color="secondary" numberOfLines={1} style={styles.value}>
            {value}
          </Text>
        ) : null}
        {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
        {accessory === 'chevron' ? (
          <Icon name="chevron-right" size={22} color="tertiary" style={styles.accessory} />
        ) : null}
        {accessory === 'checkmark' ? <Icon name="check" size={22} color="accent" style={styles.accessory} /> : null}
        {accessory === 'info' ? (
          <Icon name="information-outline" size={22} color="accent" style={styles.accessory} />
        ) : null}
      </View>
    </>
  );

  const a11yState = {
    'aria-checked': selectable ? selected : undefined,
    'aria-selected': !selectable && selected ? true : undefined,
    'aria-disabled': disabled || undefined,
  };
  const role = selectable ? 'checkbox' : interactive ? 'button' : undefined;

  if (!interactive) {
    return (
      <View
        style={[styles.row, selected && styles.selected, disabled && styles.disabled, style]}
        // Grouped for screen readers, unless a trailing control (Switch…) must stay reachable.
        accessible={!trailing}
        accessibilityRole={role}
        accessibilityLabel={label}
        accessibilityHint={accessibilityHint}
        {...a11yState}
        accessibilityActions={accessibilityActions}
        onAccessibilityAction={onAccessibilityAction}
        testID={testID}
      >
        {body}
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={disabled}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      {...a11yState}
      accessibilityActions={accessibilityActions}
      onAccessibilityAction={onAccessibilityAction}
      testID={testID}
      style={({ pressed }) => [
        styles.row,
        selected && styles.selected,
        hovered && !pressed && { backgroundColor: theme.colors.fillHover },
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {body}
    </Pressable>
  );
}

const useRowStyles = makeStyles((t) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: space.lg,
    minHeight: layout.rowMinHeight,
  },
  pressed: {
    backgroundColor: t.colors.fillPressed,
  },
  selected: {
    backgroundColor: t.colors.fillSelected,
  },
  disabled: {
    opacity: 0.45,
  },
  leading: {
    marginRight: space.md,
    paddingVertical: space.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: space.lg,
    paddingVertical: space.md - 1,
    minHeight: layout.rowMinHeight,
  },
  separator: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: layout.hairline,
    backgroundColor: t.colors.separator,
  },
  texts: {
    flex: 1,
    justifyContent: 'center',
  },
  subtitle: {
    marginTop: 1,
  },
  value: {
    marginLeft: space.sm,
    maxWidth: '55%',
    textAlign: 'right',
  },
  trailing: {
    marginLeft: space.sm,
    flexDirection: 'row',
    alignItems: 'center',
  },
  accessory: {
    marginLeft: space.xs,
    marginRight: -space.xs,
  },
}));

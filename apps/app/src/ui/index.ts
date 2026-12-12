// Design-system barrel. Screens import everything from here: `import { Screen, Row, useToast } from '../ui';`
// Read src/ui/README.md first.

// Theme (re-exported so screens need a single import)
export {
  useAppTheme,
  makeStyles,
  ElevatedScope,
  space,
  radius,
  typography,
  layout,
  motion,
  fonts,
  continuousCorners,
  hitSlopFor,
} from '../theme';
export type { AppTheme, ColorTokens, FileKind, Hue, ColorSchemePreference, TypographyVariant } from '../theme';

export { UIProvider } from './UIProvider';
export type { UIProviderProps } from './UIProvider';

export { useScreenLayout, getGridColumns } from './layout';
export type { ScreenLayout, ContentWidth } from './layout';

export { Text } from './Text';
export type { TextProps, TextColor } from './Text';

export { Icon, IconTile } from './Icon';
export type { IconName, IconColor, IconProps, IconTileProps, Tone } from './Icon';

export { Screen } from './Screen';
export type { ScreenProps } from './Screen';

export { Header } from './Header';
export type { HeaderProps } from './Header';

export { Section, Row, Card, Divider, SelectionIndicator } from './List';
export type { SectionProps, RowProps, RowAccessory, SelectionIndicatorProps } from './List';

export { Button, IconButton, HeaderButton } from './Button';
export type { ButtonProps, ButtonVariant, ButtonSize, IconButtonProps, HeaderButtonProps } from './Button';

export { TextField } from './TextField';
export type { TextFieldProps } from './TextField';

export { SearchBar } from './SearchBar';
export type { SearchBarProps } from './SearchBar';

export { SelectField, OptionSheet, filterOptions } from './SelectField';
export type { SelectFieldProps, OptionSheetProps, SelectOption } from './SelectField';

export { SegmentedControl, Switch } from './Controls';
export type { SegmentedControlProps, SegmentOption, SwitchProps } from './Controls';

export { Sheet, ActionSheet } from './Sheet';
export type { SheetProps, ActionSheetProps, ActionSheetAction } from './Sheet';

export { ConfirmDialog, PromptDialog, DialogProvider, useDialog } from './Dialog';
export type {
  ConfirmDialogProps,
  PromptDialogProps,
  DialogApi,
  ConfirmOptions,
  PromptOptions,
  AlertOptions,
} from './Dialog';

export { ToastProvider, useToast } from './Toast';
export type { ToastApi, ToastOptions, ToastType } from './Toast';

export { EmptyState, ErrorState, LoadingState, Skeleton, SkeletonRow, SkeletonList } from './States';
export type { EmptyStateProps, ErrorStateProps, LoadingStateProps, SkeletonProps, StateAction } from './States';

export { ProgressBar, ProgressBanner, Banner, OfflineBanner } from './Feedback';
export type { ProgressBarProps, ProgressBannerProps, BannerProps, BannerTone } from './Feedback';

export { FileIcon } from './FileIcon';
export type { FileIconProps } from './FileIcon';
export { getFileKind, getFileIconName, fileKindLabel } from './fileKind';

export { Chip, Badge } from './Chip';
export type { ChipProps, BadgeProps } from './Chip';

export { Toolbar, FooterBar } from './Bars';
export type { ToolbarProps, ToolbarAction } from './Bars';

export { Breadcrumbs } from './Breadcrumbs';
export type { BreadcrumbsProps } from './Breadcrumbs';

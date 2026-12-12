# src/ui: the design system

Everything a screen needs comes from one import:

```tsx
import { Screen, Header, Section, Row, Text, useAppTheme, space, useToast } from '../ui';
```

Feel: Apple's Files app. Calm, system font, one accent colour (blue), inset grouped lists, hairline separators,
44pt touch targets, continuous corners, no shadows. Light and dark follow the system. Every primitive renders
on iOS, iPad, Mac and react-native-web. A live showcase of every primitive is in `__dev__/Gallery.tsx`.

## Rules

1. **Never hardcode a colour.** No `'#…'`, `'white'` or `rgba()` in screens. Read `useAppTheme().colors.*`, or use a
   primitive's `color` / `tone` prop. If a token is missing, add it to `src/theme/colors.ts` (both schemes).
2. **Never hardcode spacing or radii.** Use `space.*` (4-pt scale: `xxs 2, xs 4, sm 8, md 12, lg 16, xl 20, xxl 24,
   xxxl 32, huge 48`) and `radius.*` (`sm 8` small tiles · `md 10` buttons/fields · `lg 12` sections/cards/grid tiles
   · `xl 16` sheets/dialogs · `pill`). Spread `continuousCorners` into any style with a radius.
3. **Text only through `<Text variant color>`.** Never use `Text` from `react-native` or `react-native-paper`.
4. **No `Alert.alert`** (it does nothing on web). Use toast, dialog or inline message (table below).
5. **No react-native-paper components in new code.** `UIProvider` still themes Paper so leftovers match.
6. **Icons are MaterialCommunityIcons names**, type-checked (`IconName`). Decorative icons are hidden from screen
   readers; icon-only buttons require `accessibilityLabel`.
7. **Styles:** `StyleSheet` + tokens. For themed styles use `makeStyles` (cached per theme):
   ```tsx
   const useStyles = makeStyles((t) => ({ meta: { color: t.colors.textSecondary, marginTop: space.xs } }));
   ```
8. **Never two modals at once** (iOS can't present a Modal while another is up). `ActionSheet` runs the chosen
   action only after it has closed. `useDialog()` resolves only after the dialog has closed. For anything else, open
   the next modal from `onClosed`. Inside an open `Sheet`, render a declarative `<ConfirmDialog>`/`<PromptDialog>`
   as a child of the sheet's content; don't call `useDialog()` there.
9. **Spacing rhythm:** page gutter comes from `Screen` (16 compact, 20 wide). `Section` has 24 below it. Fields
   have 16 below them. Stack free content with `gap: space.md`, and separate groups with `space.xxl`.

## Toast, dialog or inline?

| Situation | Use |
|---|---|
| Action succeeded ("Copied", "Renamed", "3 files deleted") | `toast.success(msg)`. Add `action: { label: 'Undo' }` when reversible. Not for "Success" + obvious result: if the list already shows it, say nothing. |
| An action failed (rename, delete, upload) | `toast.error("Couldn't rename “x”. Try again.")` |
| Irreversible or destructive (delete, disconnect) | `ConfirmDialog` / `dialog.confirm({ destructive: true })`. Title = question, confirm label = verb. |
| Need one value (new folder, rename) | `PromptDialog` / `dialog.prompt({ validate })` |
| A form submit failed (connection test 403) | `<Banner tone="error">` above the form. Field errors use `TextField error=`. |
| A whole screen failed to load | `<ErrorState onRetry details>` |
| Offline / partial failure that persists | `<OfflineBanner>` / `<Banner>` |
| Long batch (uploads, copies) | `<ProgressBanner>` inline, not a blocking modal |
| Choosing among actions for an item | `<ActionSheet>` (long-press / "…" / "+") |

Copy: sentence case, plain words, no "Success"/"Error" titles, name the object (`“photo.jpg”`), say what to do next.

## Setup (App.tsx owner)

```tsx
<SafeAreaProvider>
  <UIProvider>{/* colorScheme="system" | "light" | "dark" */}
    <ClipboardProvider>…screens…</ClipboardProvider>
  </UIProvider>
</SafeAreaProvider>
```

`UIProvider` = theme + Paper theme + status bar style + toasts + dialogs (+ a SafeAreaProvider if none is above).
It replaces `PaperProvider`. Remove the other `StatusBar`s and any top-level `SafeAreaView`: `Screen` owns insets.
**Dark mode on iOS also needs `"userInterfaceStyle": "automatic"` in `app.json`** (it is `"light"` today, which
pins the native appearance).

## Layout

### Screen

```tsx
<Screen header={<Header … />} scroll>…</Screen>                        // settings, forms, details (grouped bg)
<Screen header={…} background="base" padded={false}>{flatList}</Screen> // file browser list (full-bleed rows)
<Screen header={…} width="wide" background="base">{grid}</Screen>       // grid on iPad / Mac
<Screen header={…} banner={<OfflineBanner visible={offline} />} footer={selecting ? <Toolbar … /> : undefined} />
```

Props: `header`, `banner`, `footer` (`Toolbar` / `FooterBar`), `background 'grouped'|'base'`, `scroll`,
`width 'readable'(720)|'wide'(1180)|'full'`, `padded` (default true), `refreshControl`, `scrollRef`.
Screen applies the top/left/right safe areas. With `scroll` it also pads the bottom. With a FlatList, pad the end
yourself:

```tsx
const { bottomInset, contentWidth, isWide } = useScreenLayout();
<FlatList contentContainerStyle={{ paddingBottom: bottomInset + space.xxl }} … />
```

Grid sizing: `const { columns, itemWidth } = getGridColumns(contentWidth, 104, space.sm);`

### Header

```tsx
<Header large title="Buckets" right={<><IconButton icon="cog-outline" accessibilityLabel="Settings" onPress={…} />
  <IconButton icon="plus" accessibilityLabel="Add Connection" onPress={…} /></>}>
  <SearchBar value={q} onChangeText={setQ} onCancel={() => setQ('')} />   {/* optional accessory */}
</Header>
<Header title="photos" subtitle="12 items" onBack={goUp} backLabel="my-bucket" right={<HeaderButton title="Select" onPress={…} />} />
<Header title="2 Selected" left={<HeaderButton title="Select All" onPress={…} />} right={<HeaderButton title="Done" emphasized onPress={…} />} />
```

The title stays centred whatever the side widths. For a file name as title, pass `titleMiddleEllipsis` (keeps the extension visible on iOS). Keep 1 to 3 right actions. Put overflow actions in an `ActionSheet` behind `dots-horizontal-circle-outline`. No FABs.

## Lists

```tsx
<Section title="Connection" footer="Keys are stored in the iOS Keychain.">
  <Row title="Provider" value="Hetzner" />
  <Row title="Endpoint" subtitle={endpoint} subtitleMono subtitleLines={2} />
  <Row title="Open Bucket" icon="folder-outline" accessory="chevron" onPress={…} />
  <Row title="Show file names" trailing={<Switch value={v} onValueChange={setV} />} />
  <Row title="Delete Connection" icon="trash-can-outline" destructive onPress={confirmDelete} />
</Section>
```

`Row` props: `title`, `subtitle`, `value` (trailing grey text), `icon` + `iconTone`, `leading` (any node:
`FileIcon`, a thumbnail), `trailing` (Switch, Badge, IconButton), `accessory 'none'|'chevron'|'checkmark'|'info'`,
`onPress`, `onLongPress`, `disabled`, `destructive`, `selectable` + `selected` (multi-select circle + highlight),
`middleEllipsis` (file names; tail on web), `titleLines`, `subtitleLines`, `subtitleMono`, `separator`,
`accessibilityActions`.

- Inside a `Section`, separators are automatic. In a FlatList pass `separator={index > 0}`.
- Navigation rows get `accessory="chevron"`. Action rows don't.
- A row with an interactive `trailing` (e.g. a "…" IconButton): screen readers see only the row, so also pass
  `accessibilityActions={[{ name: 'more', label: 'More actions' }]}` + `onAccessibilityAction`.
- `Card` = rounded surface for free content (`padded` default). `Divider inset={n}` = hairline.

File row (browser, list mode):

```tsx
<Row
  title={item.name}
  subtitle={item.isFolder ? 'Folder' : `${size} · ${date}`}
  leading={isImage ? <ImageThumbnail … size={layout.fileIconSize} /> : <FileIcon name={item.name} isFolder={item.isFolder} />}
  middleEllipsis
  accessory={item.isFolder && !selecting ? 'chevron' : 'none'}
  selectable={selecting}
  selected={selectedKeys.includes(item.key)}
  onPress={…}
  onLongPress={() => openItemActions(item)}
  separator={index > 0}
/>
```

Grid tile (compose it from tokens): `Pressable` with `width = height = itemWidth`, `borderRadius: radius.lg`,
`backgroundColor: colors.surface`, `overflow: 'hidden'`, `...continuousCorners`. Inside: a thumbnail, or a centred
`<FileIcon size={itemWidth * 0.5} variant="glyph" />`. Below it a `Text variant="caption1" numberOfLines={1}`
name. When selecting, put `<SelectionIndicator selected={…} variant="overlay" />` absolutely at `top/right: space.sm`.
Show a selected tile with `borderWidth: 2, borderColor: colors.accent`, and a pressed one with `opacity: 0.7`.

`FileIcon`: `name`, `isFolder`, `size` (default 36), `variant 'tile'|'glyph'`. Helpers: `getFileKind(name, isFolder)`
→ `'folder'|'image'|'video'|'audio'|'document'|'code'|'archive'|'other'`, `getFileIconName`, `fileKindLabel[kind]`.
Tints: `colors.fileKind[kind].fg / .bg`.

## Controls

```tsx
<Button title="Add Connection" onPress={…} loading={testing} />          // variant 'primary' (default): one per view
<Button title="Upload" variant="secondary" icon="tray-arrow-up" />       // tinted
<Button title="Show Details" variant="plain" size="small" />
<Button title="Delete" destructive />                                    // any variant can be destructive
<IconButton icon="dots-horizontal-circle-outline" accessibilityLabel="More" onPress={…} />  // variant plain|tinted|filled, size small|medium|large, color, selected
<HeaderButton title="Done" emphasized onPress={…} />
<SegmentedControl options={[{ value: 'list', icon: 'view-list', accessibilityLabel: 'List' },
  { value: 'grid', icon: 'view-grid-outline', accessibilityLabel: 'Grid' }]} value={mode} onChange={setMode} />
<Switch value={on} onValueChange={setOn} accessibilityLabel="Show file names" />
<Chip label="Images" icon="file-image-outline" selected={f} onPress={…} />   // lay out chips in a wrapping row
<Badge label={3} tone="accent" filled />   <Badge label="Read-only" />         // tone accent|neutral|destructive|success|warning
<Breadcrumbs segments={[{ key: '', label: bucket }, { key: 'a/', label: 'a' }]} onPress={(i) => …} maxSegmentWidth={160} />
```

Button sizes: `small` 34pt (touch area extended to 44), `medium` 44, `large` 50. In a column a Button stretches.
In a centred column or a row it sizes to its content. Use `style={{ flex: 1 }}` to share a row.

## Forms

```tsx
<TextField label="Bucket name" value={name} onChangeText={setName} placeholder="my-bucket" mono
  helper="Exactly as in your provider's console." error={errors.name} clearable
  returnKeyType="next" onSubmitEditing={() => keyRef.current?.focus()} />
<TextField ref={keyRef} label="Secret key" value={secret} onChangeText={setSecret} secure error={errors.secret} />
<SelectField label="Provider" value={type} options={providerOptions} onChange={setType} />
<SelectField label="Region" value={region} options={regions /* {value,label,description?} */}
  onChange={setRegion} placeholder="Select a region" error={errors.region} />   // searchable sheet when > 8 options
```

An option may carry `leading` (any node, e.g. a brand tile) instead of `icon`; it shows in the option list only.

`TextField` passes through TextInput props (`keyboardType`, `autoComplete`, `textContentType`…). `secure`/`mono`
turn off autocapitalise and autocorrect. Validate on submit, then live once a field is touched. Errors go under the
field, and a failed connection test goes in a `Banner` at the top. `OptionSheet` is the picker on its own (sort orders, etc.).

## Overlays

```tsx
<Sheet visible={open} onDismiss={() => setOpen(false)} title="Add Connection"
  headerLeft={<HeaderButton title="Cancel" onPress={close} />}
  footer={<Button title="Add Connection" onPress={submit} loading={busy} />}>
  {/* Sections / fields; scrolls; keyboard-safe; centred card on iPad/Mac/web */}
</Sheet>
```

Sheet props: `size 'auto'|'large'`, `scrollable` (false if you render a FlatList, then give it `flex: 1`),
`padded`, `background 'grouped'|'base'`, `dismissible`, `footer`, `onClosed`, `maxWidth`. Content inside sheets and
dialogs is automatically drawn with elevated colours (`ElevatedScope`). Keep reading `colors.surface` as usual.

```tsx
<ActionSheet visible={!!target} onDismiss={() => setTarget(null)} title={target?.name} message="1.2 MB"
  actions={[{ label: 'Rename', icon: 'pencil-outline', onPress: rename },
            { label: 'Delete', icon: 'trash-can-outline', destructive: true, onPress: askDelete }]} />

const dialog = useDialog();
if (await dialog.confirm({ title: `Delete “${name}”?`, message: "This can't be undone.", confirmLabel: 'Delete', destructive: true })) …
const folder = await dialog.prompt({ title: 'New Folder', placeholder: 'Name', confirmLabel: 'Create',
  validate: (v) => (v.includes('/') ? 'A name can’t contain “/”.' : null) });        // string | null
const newName = await dialog.prompt({ title: 'Rename', initialValue: item.name, selectBaseName: true, confirmLabel: 'Rename' });
await dialog.alert({ title: 'Saved to Files' });                                   // rare; prefer a toast
```

Declarative versions: `<ConfirmDialog visible title message confirmLabel destructive onConfirm onCancel />`.
`onConfirm` may return a Promise: the button spins, and you close the dialog on success.
`<PromptDialog visible title initialValue validate onSubmit onCancel />`: if `onSubmit` rejects, its message shows
under the field and the dialog stays open (good for "A file with this name already exists").

```tsx
const toast = useToast();
toast.success('Path copied');
toast.error("Couldn't delete “photos”.");
toast.show({ message: '3 files deleted', type: 'success', action: { label: 'Undo', onPress: undo } });
```

Toasts sit above the home indicator, a Screen footer and the keyboard. One at a time: a new one replaces the current one. They
are drawn under open Modals, so show them after closing a sheet (from `onClosed` if needed).

## States and feedback

```tsx
<LoadingState label="Loading files…" />             // whole region. For lists prefer:
<SkeletonList count={8} />                          // also SkeletonRow, Skeleton({ width, height, borderRadius })
<EmptyState icon="folder-open-outline" title="This folder is empty" message="Upload files or create a folder."
  action={{ label: 'Upload Files', icon: 'tray-arrow-up', onPress: upload }} />
<EmptyState icon="cloud-outline" title="No connections yet" message="Connect an S3 bucket to browse its files."
  action={{ label: 'Add Connection', onPress: add }} />
<ErrorState message="Access denied (403). Check the access key and secret." onRetry={load}
  secondaryAction={{ label: 'Edit Connection', onPress: edit }}
  details={[{ label: 'Endpoint', value: provider.endpoint }, { label: 'Region', value: provider.region ?? '—' }]} />
<Banner tone="error" title="Couldn't connect" message={msg} />                     // tone info|success|warning|error, action, onDismiss
<OfflineBanner visible={isOffline} />                                                // put in <Screen banner>
<ProgressBanner title="Uploading 3 files" subtitle="photo.jpg · 1 of 3" progress={0.42} onCancel={cancel} />
<ProgressBanner title="2 of 3 uploads failed" status="error" onDismiss={…} action={{ label: 'Retry Failed', onPress: retry }} />
<ProgressBar progress={0.3} />   <ProgressBar />   // no progress = indeterminate
```

`fill={false}` makes Empty/Error/Loading states inline (inside a Section) instead of filling the screen.

## Theme reference

`useAppTheme()` → `{ scheme, isDark, elevated, colors, space, radius, typography, fonts, layout, motion }`.

- Backgrounds: `bgGrouped` (grouped screens), `bgBase` (plain lists, viewers), `bgElevated` (sheets), `surface` (cells/cards/fields).
- Text: `textPrimary`, `textSecondary` (AA everywhere), `textTertiary` (placeholders, chevrons: 3:1 only, never body copy).
- `separator`, `border`. Accent: `accent` (text/icons), `accentFill` + `onAccent` (filled), `accentTint` (soft bg).
- Status: `destructive`/`destructiveFill`/`destructiveTint`, `success`/`successTint`, `warning`/`warningTint`.
- Fills: `fillPressed`, `fillHover`, `fillSelected`, `fillSecondary`, `fillDisabled`. Also `overlay`, `skeleton`, `inverse*` (toasts).
- `fileKind[kind].fg/.bg`. `hues[hue].fg/.bg` (`Hue`: orange, red, pink, purple, indigo, blue, teal, green, gray) for brand-coded tiles such as provider monograms, never for status. `syntax.key/string/number/keyword/comment/punctuation` for the JSON/YAML/text viewers.
- Typography (`<Text variant>`): `largeTitle 34 bold`, `title1 28 bold`, `title2 22 bold`, `title3 20 semibold`,
  `headline 17 semibold`, `body 17`, `callout 16`, `subhead 15`, `footnote 13`, `caption1 12`, `caption2 11`.
  Text also takes `color` (`primary|secondary|tertiary|accent|destructive|success|warning|onAccent|inverse`),
  `weight`, `align`, `mono` (code, paths, keys), `tabular` (sizes, counts).
- `layout`: `minTouchTarget 44`, `rowMinHeight 44`, `fileIconSize 36`, `wideBreakpoint 700`, `maxReadableWidth 720`, `maxWideWidth 1180`.
- Viewers: monospaced content = `<Text variant="footnote" mono selectable>` on `bgBase`, with syntax colours from
  `colors.syntax`. A CSV header row uses `fillSecondary`, and its grid lines use `separator`.

## Accessibility and platform notes

- Font scaling stays on. Chrome (headers, segmented, badges) caps it with `maxFontSizeMultiplier`. Don't set fixed
  heights on rows that contain text. Use `minHeight`.
- Every interactive element is 44pt or extends its hit area. Pass `accessibilityLabel` on icon-only controls.
- States use `aria-*` props (`aria-selected`, `aria-checked`, `aria-disabled`, `aria-busy`), which work on iOS and web.
  `accessibilityState` is ignored by react-native-web.
- Animations use the native driver except on web, and respect Reduce Motion.
- Web: no `PlatformColor`, `ActionSheetIOS`, or `Alert.*`. Escape closes sheets. `ellipsizeMode="middle"` becomes tail.
- Tests: under Jest, animations are JS-driven and infinite loops are off, so overlays close and `await dialog.*`
  resolves. `jest.setup.js` marks icon fonts as loaded.

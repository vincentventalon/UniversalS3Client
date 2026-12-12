/**
 * Dev-only showcase of every primitive, in both schemes. Not imported by the app.
 * Used by src/ui/__tests__/ui.test.tsx (render smoke test) and for visual checks:
 * temporarily register <GalleryApp /> as the root to look at it on web or device.
 */
import React, { useState } from 'react';
import { View } from 'react-native';
import {
  ActionSheet,
  Badge,
  Banner,
  Breadcrumbs,
  Button,
  Chip,
  ColorSchemePreference,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  FileIcon,
  Header,
  HeaderButton,
  IconButton,
  LoadingState,
  OfflineBanner,
  ProgressBanner,
  ProgressBar,
  Row,
  Screen,
  SearchBar,
  Section,
  SegmentedControl,
  SelectField,
  Sheet,
  SkeletonList,
  space,
  Switch,
  Text,
  TextField,
  Toolbar,
  UIProvider,
  useDialog,
  useToast,
} from '../index';

const REGIONS = Array.from({ length: 30 }, (_, i) => ({
  value: `region-${i + 1}`,
  label: `region-${i + 1}`,
  description: ['Frankfurt', 'Ireland', 'Paris', 'Tokyo', 'São Paulo', 'Oregon'][i % 6],
}));

const PROVIDERS = [
  { value: 'aws', label: 'AWS' },
  { value: 'hetzner', label: 'Hetzner' },
  { value: 'cloudflare', label: 'Cloudflare R2' },
];

const FILES = [
  { name: 'photos', isFolder: true },
  { name: 'IMG_20240512_183455_0042_final_export.heic' },
  { name: 'trailer.mp4' },
  { name: 'podcast-ep12.m4a' },
  { name: 'invoice-2024.pdf' },
  { name: 'config.yaml' },
  { name: 'backup.tar.gz' },
  { name: 'README' },
];

export function GalleryApp({ initialScheme = 'system' }: { initialScheme?: ColorSchemePreference }) {
  const [scheme, setScheme] = useState<ColorSchemePreference>(initialScheme);
  return (
    <UIProvider colorScheme={scheme}>
      <Gallery scheme={scheme} onScheme={setScheme} />
    </UIProvider>
  );
}

function Gallery({
  scheme,
  onScheme,
}: {
  scheme: ColorSchemePreference;
  onScheme: (s: ColorSchemePreference) => void;
}) {
  const toast = useToast();
  const dialog = useDialog();
  const [query, setQuery] = useState('');
  const [bucket, setBucket] = useState('');
  const [secret, setSecret] = useState('abc123');
  const [provider, setProvider] = useState<string>('aws');
  const [region, setRegion] = useState<string | null>(null);
  const [view, setView] = useState<'list' | 'grid'>('list');
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [offline, setOffline] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [actions, setActions] = useState(false);
  const [confirm, setConfirm] = useState(false);

  const toggle = (name: string) =>
    setSelected((keys) => (keys.includes(name) ? keys.filter((k) => k !== name) : [...keys, name]));

  return (
    <Screen
      scroll
      header={
        <Header
          large
          title="Buckets"
          subtitle="Design system gallery"
          right={
            <>
              <IconButton icon="plus" accessibilityLabel="Add connection" onPress={() => setSheet(true)} />
              <IconButton icon="cog-outline" accessibilityLabel="Settings" onPress={() => setActions(true)} />
            </>
          }
        >
          <SearchBar value={query} onChangeText={setQuery} onCancel={() => {}} />
        </Header>
      }
      banner={<OfflineBanner visible={offline} onRetry={() => setOffline(false)} />}
      footer={
        selecting ? (
          <Toolbar
            actions={[
              { icon: 'content-copy', label: 'Copy', onPress: () => toast.success(`${selected.length} copied`) },
              { icon: 'share-variant-outline', label: 'Share', onPress: () => {}, disabled: selected.length !== 1 },
              {
                icon: 'trash-can-outline',
                label: 'Delete',
                destructive: true,
                onPress: () => setConfirm(true),
                disabled: selected.length === 0,
              },
            ]}
          />
        ) : undefined
      }
    >
      <Section title="Appearance">
        <View style={{ padding: space.md }}>
          <SegmentedControl
            options={[
              { value: 'system', label: 'System' },
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
            value={scheme}
            onChange={onScheme}
          />
        </View>
        <Row
          title="Offline banner"
          trailing={<Switch value={offline} onValueChange={setOffline} accessibilityLabel="Offline banner" />}
        />
        <Row
          title="Selection mode"
          trailing={<Switch value={selecting} onValueChange={setSelecting} accessibilityLabel="Selection mode" />}
        />
      </Section>

      <Section title="Connections" footer="Rows: icon tile, value, chevron, badge, destructive.">
        <Row title="my-photos" subtitle="AWS · eu-west-3" icon="cloud-outline" accessory="chevron" onPress={() => {}} />
        <Row
          title="backups"
          subtitle="Hetzner · fsn1"
          icon="server"
          value="fsn1"
          accessory="chevron"
          onPress={() => {}}
        />
        <Row title="Read-only bucket" icon="lock-outline" iconTone="neutral" trailing={<Badge label="Read-only" />} />
        <Row title="Delete Connection" icon="trash-can-outline" destructive onPress={() => setConfirm(true)} />
      </Section>

      <Breadcrumbs
        segments={[
          { key: '', label: 'my-photos' },
          { key: 'a/', label: '2024' },
          { key: 'a/b/', label: 'holidays' },
        ]}
        onPress={(i) => toast.info(`Go to segment ${i}`)}
        style={{ marginBottom: space.md }}
      />
      <SegmentedControl
        options={[
          { value: 'list', icon: 'view-list', accessibilityLabel: 'List' },
          { value: 'grid', icon: 'view-grid-outline', accessibilityLabel: 'Grid' },
        ]}
        value={view}
        onChange={setView}
        style={{ marginBottom: space.lg, alignSelf: 'flex-start', width: 120 }}
      />

      <Section title="Files">
        {FILES.map((f) => (
          <Row
            key={f.name}
            title={f.name}
            subtitle={f.isFolder ? 'Folder' : '1.2 MB · 12 May 2024'}
            leading={<FileIcon name={f.name} isFolder={f.isFolder} />}
            middleEllipsis
            selectable={selecting}
            selected={selected.includes(f.name)}
            accessory={!selecting && f.isFolder ? 'chevron' : 'none'}
            onPress={() => (selecting ? toggle(f.name) : toast.info(f.name))}
            onLongPress={() => setActions(true)}
          />
        ))}
      </Section>

      <Section title="Buttons">
        <View style={{ padding: space.lg, gap: space.md }}>
          <Button title="Primary" onPress={() => toast.success('Saved')} />
          <Button title="Secondary" variant="secondary" icon="tray-arrow-up" onPress={() => {}} />
          <Button title="Plain" variant="plain" onPress={() => {}} />
          <Button title="Delete" variant="primary" destructive onPress={() => setConfirm(true)} />
          <Button title="Loading" loading onPress={() => {}} />
          <Button title="Disabled" disabled onPress={() => {}} />
          <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
            <Button title="Small" size="small" variant="secondary" onPress={() => {}} />
            <IconButton
              icon="dots-horizontal"
              variant="tinted"
              accessibilityLabel="More"
              onPress={() => setActions(true)}
            />
            <IconButton icon="plus" variant="filled" accessibilityLabel="Add" onPress={() => {}} />
            <IconButton icon="view-grid-outline" selected accessibilityLabel="Grid" onPress={() => {}} />
            <Chip label="Images" icon="file-image-outline" selected onPress={() => {}} />
            <Badge label={3} tone="accent" filled />
          </View>
        </View>
      </Section>

      <Text variant="headline" style={{ marginBottom: space.sm }}>
        Form
      </Text>
      <TextField
        label="Bucket name"
        value={bucket}
        onChangeText={setBucket}
        placeholder="my-bucket"
        helper="Lowercase letters, numbers and hyphens."
        clearable
        mono
      />
      <TextField label="Secret key" value={secret} onChangeText={setSecret} secure error="Secret key is required" />
      <SelectField label="Provider" value={provider} options={PROVIDERS} onChange={setProvider} />
      <SelectField label="Region" value={region} options={REGIONS} onChange={setRegion} placeholder="Select a region" />

      <Text variant="headline" style={{ marginBottom: space.sm }}>
        Feedback
      </Text>
      <Banner tone="error" title="Couldn't connect" message="403 – Access denied. Check the access key and secret." />
      <Banner tone="success" message="Connection added." onDismiss={() => {}} />
      <ProgressBanner title="Uploading 3 files" subtitle="photo.jpg · 1 of 3" progress={0.42} onCancel={() => {}} />
      <View style={{ height: space.md }} />
      <ProgressBanner title="2 of 3 uploads failed" status="error" onDismiss={() => {}} />
      <View style={{ height: space.md }} />
      <ProgressBar />
      <View style={{ height: space.lg }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginBottom: space.lg }}>
        <Button title="Toast success" size="small" variant="secondary" onPress={() => toast.success('Path copied')} />
        <Button
          title="Toast + Undo"
          size="small"
          variant="secondary"
          onPress={() => toast.show({ message: '3 files deleted', action: { label: 'Undo', onPress: () => {} } })}
        />
        <Button
          title="Toast error"
          size="small"
          variant="secondary"
          onPress={() => toast.error("Couldn't rename the file")}
        />
        <Button
          title="Prompt"
          size="small"
          variant="secondary"
          onPress={async () => {
            const name = await dialog.prompt({
              title: 'Rename File',
              initialValue: 'report-final.pdf',
              selectBaseName: true,
              confirmLabel: 'Rename',
              validate: (v) => (v.includes('/') ? 'A name can’t contain “/”.' : null),
            });
            if (name) toast.success(`Renamed to ${name}`);
          }}
        />
        <Button
          title="Confirm"
          size="small"
          variant="secondary"
          onPress={async () => {
            const ok = await dialog.confirm({
              title: 'Delete “photos”?',
              message: 'The folder and its 128 objects will be deleted. This can’t be undone.',
              confirmLabel: 'Delete',
              destructive: true,
            });
            if (ok) toast.info('Deleted');
          }}
        />
      </View>

      <Section title="States">
        <EmptyState
          icon="folder-open-outline"
          title="This folder is empty"
          message="Upload files or create a folder."
          action={{ label: 'Upload Files', icon: 'tray-arrow-up', onPress: () => {} }}
          fill={false}
        />
      </Section>
      <Section>
        <ErrorState
          message="403 – Access denied. Check the access key and secret."
          onRetry={() => {}}
          details={[
            { label: 'Endpoint', value: 'https://s3.eu-west-3.amazonaws.com' },
            { label: 'Region', value: 'eu-west-3' },
          ]}
          fill={false}
        />
      </Section>
      <Section>
        <LoadingState label="Loading files…" fill={false} />
      </Section>
      <Section>
        <SkeletonList count={3} />
      </Section>

      <Sheet
        visible={sheet}
        onDismiss={() => setSheet(false)}
        title="Add Connection"
        headerLeft={<HeaderButton title="Cancel" onPress={() => setSheet(false)} />}
        headerRight={<HeaderButton title="Add" emphasized onPress={() => setSheet(false)} />}
        footer={<Button title="Test & Add" onPress={() => setSheet(false)} />}
      >
        <Banner tone="error" message="403 – Access denied." />
        <TextField label="Bucket name" value={bucket} onChangeText={setBucket} placeholder="my-bucket" mono />
        <SelectField label="Provider" value={provider} options={PROVIDERS} onChange={setProvider} />
        <TextField label="Secret key" value={secret} onChangeText={setSecret} secure />
        <Section title="Advanced">
          <Row
            title="Path-style URLs"
            trailing={<Switch value onValueChange={() => {}} accessibilityLabel="Path-style URLs" />}
          />
        </Section>
      </Sheet>

      <ActionSheet
        visible={actions}
        onDismiss={() => setActions(false)}
        title="IMG_0042.heic"
        message="1.2 MB · 12 May 2024"
        actions={[
          {
            label: 'Rename',
            icon: 'pencil-outline',
            onPress: () => dialog.prompt({ title: 'Rename', initialValue: 'IMG_0042.heic', selectBaseName: true }),
          },
          { label: 'Copy', icon: 'content-copy', onPress: () => toast.success('Copied') },
          { label: 'Share Link', icon: 'share-variant-outline', onPress: () => {} },
          { label: 'Delete', icon: 'trash-can-outline', destructive: true, onPress: () => setConfirm(true) },
        ]}
      />

      <ConfirmDialog
        visible={confirm}
        title={`Delete ${selected.length || 1} item(s)?`}
        message="This can’t be undone."
        confirmLabel="Delete"
        destructive
        onCancel={() => setConfirm(false)}
        onConfirm={async () => {
          await new Promise((r) => setTimeout(r, 600));
          setConfirm(false);
          toast.show({ message: 'Deleted', type: 'success', action: { label: 'Undo', onPress: () => {} } });
        }}
      />
    </Screen>
  );
}

/** Not part of the UI: lets the gallery be registered quickly as a root component. */
export default function GalleryRoot() {
  return (
    <View style={{ flex: 1 }}>
      <GalleryApp />
    </View>
  );
}

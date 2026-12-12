import * as Clipboard from 'expo-clipboard';
import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { S3Provider, S3ProviderType } from '../types';
import {
  ActionSheet,
  Button,
  EmptyState,
  ErrorState,
  Header,
  IconButton,
  makeStyles,
  OfflineBanner,
  Row,
  Screen,
  SearchBar,
  Section,
  SkeletonList,
  space,
  Text,
  useToast,
} from '../ui';
import { connectionSubtitle, getBucketName, matchesQuery } from './connectionModel';
import { useIsOffline } from './NetworkStatus';
import { ProviderTile } from './ProviderTile';

/** From this many buckets on, the list gets a search field. */
const SEARCH_THRESHOLD = 7;

interface ProviderListProps {
  providers: S3Provider[];
  /** First read of the saved connections is in progress. */
  loading: boolean;
  /** The saved connections couldn't be read. */
  loadError: string | null;
  onRetryLoad: () => void;
  onOpen: (provider: S3Provider) => void;
  onAdd: () => void;
  onEdit: (provider: S3Provider) => void;
  /** Asks for confirmation, then removes. */
  onRemove: (provider: S3Provider) => void;
  onOpenSettings: () => void;
}

/** Home: the saved bucket connections. */
function ProviderList({
  providers,
  loading,
  loadError,
  onRetryLoad,
  onOpen,
  onAdd,
  onEdit,
  onRemove,
  onOpenSettings,
}: ProviderListProps) {
  const styles = useStyles();
  const toast = useToast();
  const offline = useIsOffline();
  const [query, setQuery] = useState('');
  const [actionsFor, setActionsFor] = useState<S3Provider | null>(null);
  const showSkeleton = useDelayedFlag(loading, 250);

  const searchable = providers.length >= SEARCH_THRESHOLD;
  const visible = useMemo(
    () => (searchable && query ? providers.filter((p) => matchesQuery(p, query)) : providers),
    [providers, query, searchable]
  );

  const copyEndpoint = async (provider: S3Provider) => {
    try {
      await Clipboard.setStringAsync(provider.endpoint);
      toast.success('Endpoint copied');
    } catch {
      toast.error("Couldn't copy the endpoint.");
    }
  };

  const header = (
    <Header
      large
      title="Buckets"
      right={
        <>
          <IconButton icon="cog-outline" accessibilityLabel="Settings" onPress={onOpenSettings} />
          <IconButton
            icon="plus"
            accessibilityLabel="Add Bucket"
            onPress={onAdd}
            // Adding before the saved list is read would overwrite it.
            disabled={loading || !!loadError}
            testID="add-bucket"
          />
        </>
      }
    >
      {searchable && !loading && !loadError ? (
        <SearchBar value={query} onChangeText={setQuery} onCancel={() => setQuery('')} placeholder="Search buckets" />
      ) : null}
    </Header>
  );
  const banner = (
    <OfflineBanner visible={offline} message="You're offline. Buckets can't be opened until you reconnect." />
  );

  if (loading) {
    return (
      <Screen header={header} banner={banner}>
        {showSkeleton ? (
          <View style={styles.skeleton}>
            <SkeletonList count={3} />
          </View>
        ) : null}
      </Screen>
    );
  }

  if (loadError) {
    return (
      <Screen header={header} banner={banner}>
        <ErrorState
          title="Couldn't read your buckets"
          message="Your saved connections couldn't be loaded from the Keychain. Nothing was deleted."
          onRetry={onRetryLoad}
          details={[{ label: 'Error', value: loadError }]}
        />
      </Screen>
    );
  }

  if (providers.length === 0) {
    return (
      <Screen header={header} banner={banner}>
        <View style={styles.emptyWrap} testID="home-empty">
          <View style={styles.tiles} aria-hidden>
            {EMPTY_TILES.map((type) => (
              <ProviderTile key={type} type={type} size={44} />
            ))}
          </View>
          <Text variant="title2" align="center" accessibilityRole="header">
            Connect your first bucket
          </Text>
          <Text variant="subhead" color="secondary" align="center" style={styles.emptyMessage}>
            Browse, upload and share files in Amazon S3, Cloudflare R2, Hetzner, Backblaze B2 and any S3-compatible
            storage.
          </Text>
          <Button title="Add Bucket" icon="plus" size="large" onPress={onAdd} style={styles.emptyButton} />
          <Text variant="footnote" color="secondary" align="center" style={styles.privacy}>
            Your keys stay in the Keychain on this device.
          </Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen header={header} banner={banner} scroll>
      {visible.length === 0 ? (
        <EmptyState icon="magnify" title="No results" message={`No bucket matches “${query.trim()}”.`} fill={false} />
      ) : (
        <Section footer={providers.length === 1 ? 'Tap ⓘ to edit or remove a bucket.' : undefined}>
          {visible.map((provider) => {
            const bucket = getBucketName(provider);
            return (
              <Row
                key={provider.id}
                title={bucket}
                subtitle={connectionSubtitle(provider)}
                leading={<ProviderTile type={provider.type} />}
                middleEllipsis
                subtitleLines={2}
                onPress={() => onOpen(provider)}
                onLongPress={() => setActionsFor(provider)}
                trailing={
                  <IconButton
                    icon="information-outline"
                    accessibilityLabel={`Edit ${bucket}`}
                    onPress={() => onEdit(provider)}
                    style={styles.info}
                  />
                }
                accessibilityHint="Opens the bucket"
                accessibilityActions={[
                  { name: 'activate' },
                  { name: 'edit', label: 'Edit' },
                  { name: 'remove', label: 'Remove from App' },
                ]}
                onAccessibilityAction={(e) => {
                  if (e.nativeEvent.actionName === 'activate') onOpen(provider);
                  if (e.nativeEvent.actionName === 'edit') onEdit(provider);
                  if (e.nativeEvent.actionName === 'remove') onRemove(provider);
                }}
                style={styles.row}
                testID={`bucket-row-${bucket}`}
              />
            );
          })}
        </Section>
      )}

      <ActionSheet
        visible={!!actionsFor}
        onDismiss={() => setActionsFor(null)}
        title={actionsFor ? getBucketName(actionsFor) : undefined}
        message={actionsFor ? connectionSubtitle(actionsFor) : undefined}
        actions={
          actionsFor
            ? [
                { label: 'Open', icon: 'folder-open-outline', onPress: () => onOpen(actionsFor) },
                { label: 'Edit', icon: 'pencil-outline', onPress: () => onEdit(actionsFor) },
                { label: 'Copy Endpoint', icon: 'content-copy', onPress: () => copyEndpoint(actionsFor) },
                {
                  label: 'Remove from App',
                  icon: 'trash-can-outline',
                  destructive: true,
                  onPress: () => onRemove(actionsFor),
                },
              ]
            : []
        }
      />
    </Screen>
  );
}

/** True once `on` has stayed true for `delay` ms (avoids a skeleton flash on fast loads). */
function useDelayedFlag(on: boolean, delay: number): boolean {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!on) {
      setShown(false);
      return;
    }
    const timer = setTimeout(() => setShown(true), delay);
    return () => clearTimeout(timer);
  }, [on, delay]);
  return shown;
}

const EMPTY_TILES: S3ProviderType[] = ['aws', 'digitalocean', 'wasabi', 'scaleway', 'backblaze'];

const useStyles = makeStyles(() => ({
  skeleton: {
    marginTop: space.lg,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    maxWidth: 380,
    paddingHorizontal: space.lg,
    paddingBottom: space.huge,
  },
  tiles: {
    flexDirection: 'row',
    gap: space.sm + 2,
    marginBottom: space.xxl,
  },
  emptyMessage: {
    marginTop: space.sm,
  },
  emptyButton: {
    marginTop: space.xxl,
  },
  privacy: {
    marginTop: space.lg,
  },
  row: {
    minHeight: 60,
  },
  info: {
    // Optically align the glyph with the card's inner edge, like iOS detail buttons.
    marginRight: -(space.sm + 2),
  },
}));

export default ProviderList;

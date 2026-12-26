import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, ScrollView, TextInput, TextInputProps, View } from 'react-native';
import { getProviderConfig, PROVIDER_CONFIGS } from '../config/providers';
import { extractBucketName, listBucketObjects } from '../services/s3Service';
import { S3Provider, S3ProviderType } from '../types';
import {
  Banner,
  Button,
  ConfirmDialog,
  HeaderButton,
  OptionSheet,
  Row,
  Section,
  SelectField,
  SelectOption,
  Sheet,
  space,
  Text,
  TextField,
  useScreenLayout,
} from '../ui';
import { generateId } from '../utils/idGenerator';
import {
  buildProvider,
  ConnectionDraft,
  ConnectionField,
  ConnectionProblem,
  connectionSubtitle,
  describeConnectionError,
  draftFromProvider,
  emptyDraft,
  endpointFor,
  findDuplicate,
  firstInvalidField,
  getBucketName,
  getProviderRequirements,
  isRetiredProvider,
  isUnchanged,
  normalizeAccountId,
  normalizeBucket,
  normalizeClusterId,
  normalizeDraft,
  normalizeEndpoint,
  normalizeNamespace,
  PROVIDER_DESCRIPTIONS,
  regionLabel,
  sortedProviderTypes,
  stripWhitespace,
  switchProvider,
  validateDraft,
  withTimeout,
} from './connectionModel';
import { useIsOffline } from './NetworkStatus';
import { ProviderTile } from './ProviderTile';

/** The test request gives up after this long (the SDK alone would retry for minutes). */
const TEST_TIMEOUT_MS = 20000;

export interface ProviderFormProps {
  visible: boolean;
  /** The connection to edit. Omit (or null) to add a new one. */
  initial?: S3Provider | null;
  /** Saved connections: duplicate check and "copy from another bucket". */
  existing: S3Provider[];
  onCancel: () => void;
  /** Persists the tested connection and closes the sheet. Reject to keep the form open with an error. */
  onSave: (provider: S3Provider) => Promise<void>;
  /** Edit mode only: the user confirmed removal. The parent closes the sheet. */
  onRemove?: (provider: S3Provider) => void;
  /** After the close animation: the moment to show a toast. */
  onClosed?: () => void;
}

const providerOptions = (keep?: S3ProviderType): SelectOption<S3ProviderType>[] =>
  sortedProviderTypes(keep).map((type) => ({
    value: type,
    label: PROVIDER_CONFIGS[type].name,
    description: PROVIDER_DESCRIPTIONS[type],
    leading: <ProviderTile type={type} size={32} />,
  }));

const PROVIDER_OPTIONS = providerOptions();

/**
 * Add / edit a bucket connection, in a sheet. Owns its fields; tests the connection
 * (ListObjectsV2 on the bucket root) before handing a provider to `onSave`.
 */
function ProviderForm({ visible, initial, existing, onCancel, onSave, onRemove, onClosed }: ProviderFormProps) {
  const isEdit = !!initial;
  const offline = useIsOffline();
  const { gutter, isWide } = useScreenLayout();

  const [draft, setDraft] = useState<ConnectionDraft>(() => (initial ? draftFromProvider(initial) : emptyDraft()));
  const [touched, setTouched] = useState<Partial<Record<ConnectionField, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [problem, setProblem] = useState<ConnectionProblem | null>(null);
  const [testing, setTesting] = useState(false);
  const [httpNote, setHttpNote] = useState(false);
  const [copyOpen, setCopyOpen] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const attempt = useRef(0);
  const scrollRef = useRef<ScrollView>(null);
  const fieldY = useRef<Partial<Record<ConnectionField, number>>>({});
  const fieldH = useRef<Partial<Record<ConnectionField, number>>>({});
  const viewport = useRef({ offset: 0, height: 0 });
  const focused = useRef<ConnectionField | null>(null);
  const refs = {
    endpoint: useRef<TextInput>(null),
    accountId: useRef<TextInput>(null),
    namespace: useRef<TextInput>(null),
    region: useRef<TextInput>(null),
    clusterId: useRef<TextInput>(null),
    bucket: useRef<TextInput>(null),
    accessKey: useRef<TextInput>(null),
    secretKey: useRef<TextInput>(null),
  } satisfies Record<ConnectionField, React.RefObject<TextInput | null>>;
  const pendingFocus = useRef<ConnectionField | null>(null);

  const config = getProviderConfig(draft.type);
  const req = getProviderRequirements(draft.type);
  // A connection saved for a provider the app no longer offers (Azure): the picker still names it.
  const retired = isRetiredProvider(draft.type);
  const options = useMemo(() => (retired ? providerOptions(draft.type) : PROVIDER_OPTIONS), [retired, draft.type]);
  const clean = useMemo(() => normalizeDraft(draft), [draft]);
  const validation = useMemo(() => validateDraft(clean), [clean]);

  const baseline = useMemo(() => (initial ? draftFromProvider(initial) : emptyDraft()), [initial]);
  const dirty = useMemo(() => {
    if (initial) return !isUnchanged(initial, clean);
    const b = baseline;
    return (
      clean.type !== b.type ||
      !!clean.bucket ||
      !!clean.accessKey ||
      !!clean.secretKey ||
      !!clean.accountId ||
      !!clean.namespace ||
      !!clean.clusterId ||
      !!clean.customEndpoint ||
      clean.region !== b.region
    );
  }, [initial, clean, baseline]);

  // Text fields in on-screen order, for the keyboard's "Next" key.
  const textOrder: ConnectionField[] = [
    ...(req.customEndpoint ? (['endpoint'] as const) : []),
    ...(req.accountId ? (['accountId'] as const) : []),
    ...(req.namespace ? (['namespace'] as const) : []),
    ...(req.region === 'optional-text' ? (['region'] as const) : []),
    ...(req.clusterId ? (['clusterId'] as const) : []),
    'bucket',
    'accessKey',
    'secretKey',
  ];
  const focusNext = (field: ConnectionField) => {
    const next = textOrder[textOrder.indexOf(field) + 1];
    if (next) refs[next].current?.focus();
  };

  const errorFor = (field: ConnectionField): string | undefined => {
    if (problem?.field === field && problem.fieldMessage) return problem.fieldMessage;
    if (submitted || touched[field]) return validation[field];
    return undefined;
  };

  const update = (patch: Partial<ConnectionDraft>, field?: ConnectionField) => {
    setDraft((d) => ({ ...d, ...patch }));
    // The last test result no longer describes what's typed: drop it when its field (or any, for
    // general errors) changes.
    if (problem && (!problem.field || problem.field === field)) setProblem(null);
  };

  const fieldValue = (d: ConnectionDraft, field: ConnectionField): string =>
    field === 'bucket'
      ? d.bucket
      : field === 'endpoint'
        ? d.customEndpoint
        : d[field as Exclude<ConnectionField, 'bucket' | 'endpoint'>];

  const blur = (field: ConnectionField) => {
    if (focused.current === field) focused.current = null;
    // Leaving a field with text in it starts live validation; passing through an empty field
    // (Next key, opening a picker) doesn't flag it before the first submit.
    if (fieldValue(draft, field).trim()) setTouched((t) => (t[field] ? t : { ...t, [field]: true }));
    if (field === 'endpoint' && normalizeEndpoint(draft.customEndpoint).hadHttp) setHttpNote(true);
    // Show the cleaned value once the user leaves the field (pasted "https://", spaces…).
    setDraft((d) => {
      switch (field) {
        case 'bucket':
          return { ...d, bucket: normalizeBucket(d.bucket) };
        case 'endpoint':
          return { ...d, customEndpoint: normalizeEndpoint(d.customEndpoint).host };
        case 'accountId':
          return { ...d, accountId: normalizeAccountId(d.type, d.accountId) };
        case 'namespace':
          return { ...d, namespace: normalizeNamespace(d.namespace) };
        case 'clusterId':
          return { ...d, clusterId: normalizeClusterId(d.clusterId) };
        case 'region':
          return { ...d, region: d.region.trim() };
        case 'accessKey':
          return { ...d, accessKey: stripWhitespace(d.accessKey) };
        case 'secretKey':
          return { ...d, secretKey: stripWhitespace(d.secretKey) };
        default:
          return d;
      }
    });
  };

  const changeProvider = (type: S3ProviderType) => {
    if (type === draft.type) return;
    setDraft((d) => switchProvider(d, type));
    setHttpNote(false);
    setProblem(null);
    // Fields that just appeared start untouched, even after a failed submit.
    setSubmitted(false);
    setTouched((t) => ({ bucket: t.bucket, accessKey: t.accessKey, secretKey: t.secretKey }));
  };

  const changeRegion = (region: string) => {
    setDraft((d) => ({
      ...d,
      region,
      // Linode: the cluster ID is the region's hostname part; follow the region until edited.
      clusterId: req.clusterId && (!d.clusterId || d.clusterId === d.region) ? region : d.clusterId,
    }));
    if (problem && (!problem.field || problem.field === 'region' || problem.field === 'bucket')) setProblem(null);
  };

  /** Scrolls just enough to show a field (with its helper / error) above the keyboard. */
  const ensureVisible = (field: ConnectionField) => {
    const y = fieldY.current[field];
    const h = fieldH.current[field] ?? 0;
    const { offset, height } = viewport.current;
    if (y == null || !height) return;
    if (y < offset) scrollRef.current?.scrollTo({ y: Math.max(0, y - space.sm), animated: true });
    else if (y + h > offset + height) scrollRef.current?.scrollTo({ y: y + h - height + space.sm, animated: true });
  };
  const ensureVisibleRef = useRef(ensureVisible);
  ensureVisibleRef.current = ensureVisible;

  useEffect(() => {
    // The sheet shrinks above the keyboard; a plain ScrollView doesn't follow the focused input.
    const sub = Keyboard.addListener('keyboardDidShow', () => {
      if (focused.current) ensureVisibleRef.current(focused.current);
    });
    return () => sub.remove();
  }, []);

  const focus = (field: ConnectionField) => {
    focused.current = field;
    // When the keyboard is already up (Next key), keyboardDidShow won't fire again.
    setTimeout(() => {
      if (focused.current === field) ensureVisibleRef.current(field);
    }, 120);
  };

  const scrollToField = (field: ConnectionField) => {
    const y = fieldY.current[field];
    if (y != null) scrollRef.current?.scrollTo({ y: Math.max(0, y - space.lg), animated: true });
  };

  async function submit(override?: Partial<ConnectionDraft>) {
    if (testing) return;
    Keyboard.dismiss();
    const next = normalizeDraft({ ...draft, ...override });
    setDraft(next);
    setSubmitted(true);
    setProblem(null);

    const errors = validateDraft(next);
    const first = firstInvalidField(errors);
    if (first) {
      scrollToField(first);
      if (textOrder.includes(first)) refs[first].current?.focus();
      return;
    }

    const provider = buildProvider(next, initial?.id ?? generateId());
    const duplicate = findDuplicate(existing, provider, initial?.id);
    if (duplicate) {
      setProblem({
        field: 'bucket',
        fieldMessage: 'Already in your list.',
        title: 'Already added',
        message: `“${getBucketName(duplicate)}” on ${config.name} is already in your list with this access key.`,
      });
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    if (initial && isUnchanged(initial, next)) {
      onCancel();
      return;
    }

    const run = ++attempt.current;
    setTesting(true);
    try {
      await withTimeout(listBucketObjects(provider, extractBucketName(provider), '', '/'), TEST_TIMEOUT_MS);
    } catch (error) {
      if (run !== attempt.current) return;
      setTesting(false);
      setProblem(describeConnectionError(error, next, { offline }));
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    if (run !== attempt.current) return;
    try {
      await onSave(provider);
    } catch {
      if (run !== attempt.current) return;
      setProblem({
        title: "Couldn't save",
        message: 'The connection works, but it couldn’t be saved on this device. Try again.',
      });
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    } finally {
      if (run === attempt.current) setTesting(false);
    }
  }

  const cancel = () => {
    if (dirty && !testing) {
      setConfirmDiscard(true);
      return;
    }
    attempt.current++; // ignore a test still in flight
    setTesting(false);
    onCancel();
  };

  const copyFrom = (id: string) => {
    const source = existing.find((p) => p.id === id);
    if (!source) return;
    setDraft((d) => ({ ...draftFromProvider(source), bucket: d.bucket, locationHint: '' }));
    setProblem(null);
    setHttpNote(false);
    pendingFocus.current = 'bucket';
  };

  const copyOptions: SelectOption[] = existing
    .filter((p) => !isRetiredProvider(p.type))
    .map((p) => ({
      value: p.id,
      label: getBucketName(p),
      description: connectionSubtitle(p),
      leading: <ProviderTile type={p.type} size={32} />,
    }));

  const endpointPreview = (() => {
    const url = endpointFor(clean);
    return url.includes('{') ? null : url;
  })();

  const regionOptions: SelectOption[] = config.regions.map((r) => ({ value: r.value, label: r.label }));

  const field = (name: ConnectionField, node: React.ReactNode) => (
    <View
      key={name}
      onLayout={(e) => {
        fieldY.current[name] = e.nativeEvent.layout.y;
        fieldH.current[name] = e.nativeEvent.layout.height;
      }}
    >
      {node}
    </View>
  );

  const keyProps: Partial<TextInputProps> = {
    autoCapitalize: 'none',
    autoCorrect: false,
    autoComplete: 'off',
    spellCheck: false,
    importantForAutofill: 'no',
  };
  const nextProps = (name: ConnectionField): Partial<TextInputProps> => ({
    returnKeyType: 'next',
    submitBehavior: 'submit',
    onSubmitEditing: () => focusNext(name),
  });

  const specField = (
    name: 'endpoint' | 'accountId' | 'namespace' | 'clusterId',
    spec: NonNullable<typeof req.accountId>,
    value: string,
    onChange: (v: string) => void,
    extra?: Partial<TextInputProps>
  ) =>
    field(
      name,
      <TextField
        ref={refs[name]}
        label={spec.label}
        value={value}
        onChangeText={onChange}
        placeholder={spec.placeholder}
        helper={
          name === 'endpoint' && httpNote ? '“http://” was removed: the app only connects over HTTPS.' : spec.helper
        }
        error={errorFor(name)}
        mono
        clearable
        onFocus={() => focus(name)}
        onBlur={() => blur(name)}
        {...keyProps}
        {...nextProps(name)}
        {...extra}
      />
    );

  const title = isEdit ? 'Edit Bucket' : 'Add Bucket';
  const submitLabel = testing ? 'Testing connection…' : isEdit ? 'Save' : 'Add Bucket';

  return (
    <Sheet
      visible={visible}
      onDismiss={cancel}
      onClosed={onClosed}
      dismissible={!dirty && !testing}
      title={title}
      headerLeft={<HeaderButton title="Cancel" onPress={cancel} />}
      size={isWide ? 'auto' : 'large'}
      scrollable={false}
      padded={false}
      footer={
        <Button
          title={submitLabel}
          size="large"
          loading={testing}
          onPress={() => submit()}
          accessibilityHint="Tests the connection, then saves it"
          testID="connection-submit"
        />
      }
      testID="connection-form"
    >
      <ScrollView
        ref={scrollRef}
        style={{ flexGrow: isWide ? 0 : 1, flexShrink: 1 }}
        contentContainerStyle={{ paddingHorizontal: gutter, paddingTop: space.sm, paddingBottom: space.lg }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        scrollEventThrottle={32}
        onScroll={(e) => {
          viewport.current.offset = e.nativeEvent.contentOffset.y;
        }}
        onLayout={(e) => {
          viewport.current.height = e.nativeEvent.layout.height;
          if (focused.current) ensureVisibleRef.current(focused.current);
        }}
      >
        <View pointerEvents={testing ? 'none' : 'auto'}>
          {problem ? (
            <Banner
              tone="error"
              title={problem.title}
              message={problem.message}
              action={
                problem.suggestedRegion && config.regions.some((r) => r.value === problem.suggestedRegion)
                  ? {
                      label: `Use ${regionLabel(draft.type, problem.suggestedRegion)}`,
                      onPress: () => submit({ region: problem.suggestedRegion }),
                    }
                  : undefined
              }
              onDismiss={() => setProblem(null)}
              testID="connection-error"
            />
          ) : null}
          {problem && !problem.field && problem.details ? (
            <Text
              variant="caption1"
              color="secondary"
              mono
              selectable
              style={{ marginTop: -space.sm, marginBottom: space.lg }}
            >
              {problem.details}
            </Text>
          ) : null}

          {retired ? (
            <Banner
              tone="warning"
              title={`${config.name} can’t be opened from this app`}
              message={`${PROVIDER_DESCRIPTIONS[draft.type]} doesn’t speak the S3 protocol, so this connection can’t work. You can remove it below: nothing changes in your storage account.`}
              testID="retired-provider"
            />
          ) : null}

          {!isEdit && copyOptions.length > 0 ? (
            <Section>
              <Row
                title="Copy Settings"
                subtitle="Same provider and keys as another bucket"
                subtitleLines={2}
                icon="content-copy"
                accessory="chevron"
                onPress={() => setCopyOpen(true)}
              />
            </Section>
          ) : null}

          <SelectField
            label="Provider"
            value={draft.type}
            options={options}
            onChange={changeProvider}
            sheetTitle="Provider"
            searchPlaceholder="Search providers"
            testID="provider-select"
          />

          {req.customEndpoint
            ? specField(
                'endpoint',
                req.customEndpoint,
                draft.customEndpoint,
                (v) => {
                  setHttpNote(false);
                  update({ customEndpoint: v }, 'endpoint');
                },
                {
                  keyboardType: 'url',
                  textContentType: 'URL',
                }
              )
            : null}
          {req.accountId
            ? specField('accountId', req.accountId, draft.accountId, (v) => update({ accountId: v }, 'accountId'))
            : null}
          {req.namespace
            ? specField('namespace', req.namespace, draft.namespace, (v) => update({ namespace: v }, 'namespace'))
            : null}

          {req.region === 'pick'
            ? field(
                'region',
                <SelectField
                  label="Region"
                  value={draft.region || null}
                  options={regionOptions}
                  onChange={changeRegion}
                  placeholder="Choose a region"
                  sheetTitle={`${config.name} Region`}
                  searchPlaceholder="Search regions"
                  error={errorFor('region')}
                  testID="region-select"
                />
              )
            : null}
          {req.region === 'optional-text'
            ? field(
                'region',
                <TextField
                  ref={refs.region}
                  label="Region (optional)"
                  value={draft.region}
                  onChangeText={(v) => update({ region: v }, 'region')}
                  placeholder="us-east-1"
                  helper="Only if your server asks for one."
                  error={errorFor('region')}
                  mono
                  onFocus={() => focus('region')}
                  onBlur={() => blur('region')}
                  {...keyProps}
                  {...nextProps('region')}
                />
              )
            : null}
          {req.clusterId
            ? specField('clusterId', req.clusterId, draft.clusterId, (v) => update({ clusterId: v }, 'clusterId'))
            : null}

          {field(
            'bucket',
            <TextField
              ref={refs.bucket}
              label="Bucket"
              value={draft.bucket}
              onChangeText={(v) => update({ bucket: v }, 'bucket')}
              placeholder="my-bucket"
              helper="The name exactly as in your provider's console."
              error={errorFor('bucket')}
              mono
              clearable
              onFocus={() => focus('bucket')}
              onBlur={() => blur('bucket')}
              {...keyProps}
              {...nextProps('bucket')}
              testID="bucket-input"
            />
          )}

          {field(
            'accessKey',
            <TextField
              ref={refs.accessKey}
              label="Access key"
              value={draft.accessKey}
              onChangeText={(v) => update({ accessKey: v }, 'accessKey')}
              placeholder="Access key ID"
              error={errorFor('accessKey')}
              mono
              clearable
              onFocus={() => focus('accessKey')}
              onBlur={() => blur('accessKey')}
              keyboardType="ascii-capable"
              {...keyProps}
              {...nextProps('accessKey')}
              testID="access-key-input"
            />
          )}

          {field(
            'secretKey',
            <TextField
              ref={refs.secretKey}
              label="Secret key"
              value={draft.secretKey}
              onChangeText={(v) => update({ secretKey: v }, 'secretKey')}
              placeholder="Secret access key"
              helper="Stored in the Keychain on this device. Only sent to sign requests to your provider."
              error={errorFor('secretKey')}
              secure
              mono
              onFocus={() => focus('secretKey')}
              onBlur={() => blur('secretKey')}
              keyboardType="ascii-capable"
              textContentType="none"
              {...keyProps}
              returnKeyType="go"
              onSubmitEditing={() => submit()}
              testID="secret-key-input"
            />
          )}

          {endpointPreview ? (
            <Text variant="footnote" color="secondary" style={{ marginTop: -space.xs }}>
              Connects to{' '}
              <Text variant="footnote" color="secondary" mono selectable>
                {endpointPreview}
              </Text>
            </Text>
          ) : null}

          {isEdit && onRemove ? (
            <View style={{ marginTop: space.xxxl }}>
              <Button
                title="Remove from App"
                variant="secondary"
                destructive
                icon="trash-can-outline"
                onPress={() => setConfirmRemove(true)}
              />
              <Text variant="footnote" color="secondary" align="center" style={{ marginTop: space.sm }}>
                Your bucket and its files aren’t affected.
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <OptionSheet
        visible={copyOpen}
        onDismiss={() => setCopyOpen(false)}
        onClosed={() => {
          const target = pendingFocus.current;
          pendingFocus.current = null;
          if (target && textOrder.includes(target)) refs[target].current?.focus();
        }}
        title="Copy Settings From"
        options={copyOptions}
        value={null}
        onSelect={copyFrom}
        searchPlaceholder="Search buckets"
      />
      <ConfirmDialog
        visible={confirmDiscard}
        title={isEdit ? 'Discard your changes?' : 'Discard this new bucket?'}
        message={isEdit ? 'The connection stays as it was.' : 'What you typed will be lost.'}
        confirmLabel="Discard"
        cancelLabel="Keep Editing"
        destructive
        onConfirm={() => {
          setConfirmDiscard(false);
          attempt.current++;
          onCancel();
        }}
        onCancel={() => setConfirmDiscard(false)}
      />
      {initial ? (
        <ConfirmDialog
          visible={confirmRemove}
          title={`Remove “${getBucketName(initial)}” from the app?`}
          message="Your bucket and its files stay untouched. Only the saved connection and its keys are removed from this device."
          confirmLabel="Remove"
          destructive
          onConfirm={() => {
            setConfirmRemove(false);
            onRemove?.(initial);
          }}
          onCancel={() => setConfirmRemove(false)}
        />
      ) : null}
    </Sheet>
  );
}

export default ProviderForm;

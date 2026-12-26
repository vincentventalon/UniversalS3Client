import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { listBucketObjects } from '../../services/s3Service';
import { S3Provider } from '../../types';
import { UIProvider } from '../../ui';
import ProviderForm from '../ProviderForm';
import ProviderList from '../ProviderList';
import Settings from '../Settings';

jest.mock('@aws-sdk/client-s3', () => ({}));
jest.mock('@aws-sdk/lib-storage', () => ({}));
jest.mock('@aws-sdk/s3-request-presigner', () => ({}));
jest.mock('../../services/s3Service', () => ({
  ...jest.requireActual('../../services/s3Service'),
  listBucketObjects: jest.fn(),
}));

const mockedList = listBucketObjects as jest.MockedFunction<typeof listBucketObjects>;

const wait = (ms: number) =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });

const demo: S3Provider = {
  id: 'p1',
  name: 'MinIO - demo-bucket',
  type: 'minio',
  endpoint: 'https://127.0.0.1:9100',
  accessKey: 'S3RVER',
  secretKey: 'S3RVER',
  customEndpoint: '127.0.0.1:9100',
};
const paris: S3Provider = {
  id: 'p2',
  name: 'AWS - photos',
  type: 'aws',
  endpoint: 'https://s3.eu-west-3.amazonaws.com',
  accessKey: 'AKIA',
  secretKey: 'secret',
  region: 'eu-west-3',
};

/** Saved by an older version: Azure is no longer offered (it has no S3 API). */
const azure: S3Provider = {
  id: 'p3',
  name: 'Azure - reports',
  type: 'azure',
  endpoint: 'https://acct.blob.core.windows.net',
  accessKey: 'AZKEY',
  secretKey: 'secret',
  region: 'westeurope',
  accountId: 'acct',
};

function listProps(overrides: Partial<React.ComponentProps<typeof ProviderList>> = {}) {
  return {
    providers: [demo, paris],
    loading: false,
    loadError: null,
    onRetryLoad: jest.fn(),
    onOpen: jest.fn(),
    onAdd: jest.fn(),
    onEdit: jest.fn(),
    onRemove: jest.fn(),
    onOpenSettings: jest.fn(),
    ...overrides,
  };
}

describe('ProviderList (home)', () => {
  jest.setTimeout(20000);

  it('shows the first-run state with a primary action', () => {
    const props = listProps({ providers: [] });
    render(
      <UIProvider>
        <ProviderList {...props} />
      </UIProvider>
    );
    expect(screen.getByText('Connect your first bucket')).toBeTruthy();
    fireEvent.press(screen.getByText('Add Bucket'));
    expect(props.onAdd).toHaveBeenCalled();
  });

  it('lists buckets with provider and location, and opens or edits them', () => {
    const props = listProps();
    render(
      <UIProvider>
        <ProviderList {...props} />
      </UIProvider>
    );
    expect(screen.getByText('demo-bucket')).toBeTruthy();
    expect(screen.getByText('MinIO · 127.0.0.1:9100')).toBeTruthy();
    expect(screen.getByText('AWS · eu-west-3 (Paris)')).toBeTruthy();
    expect(screen.queryByPlaceholderText('Search buckets')).toBeNull();
    fireEvent.press(screen.getByText('photos'));
    expect(props.onOpen).toHaveBeenCalledWith(paris);
    fireEvent.press(screen.getByLabelText('Edit demo-bucket'));
    expect(props.onEdit).toHaveBeenCalledWith(demo);
  });

  it('offers remove in the long-press action sheet', async () => {
    const props = listProps();
    render(
      <UIProvider>
        <ProviderList {...props} />
      </UIProvider>
    );
    fireEvent(screen.getByTestId('bucket-row-photos'), 'longPress');
    await wait(400);
    expect(screen.getByText('Copy Endpoint')).toBeTruthy();
    fireEvent.press(screen.getByText('Remove from App'));
    await wait(900);
    expect(props.onRemove).toHaveBeenCalledWith(paris);
  });

  it('filters a long list with search', () => {
    const many = Array.from({ length: 8 }, (_, i) => ({ ...demo, id: `m${i}`, name: `MinIO - bucket-${i}` }));
    render(
      <UIProvider>
        <ProviderList {...listProps({ providers: [...many, paris] })} />
      </UIProvider>
    );
    fireEvent.changeText(screen.getByPlaceholderText('Search buckets'), 'paris');
    expect(screen.getByText('photos')).toBeTruthy();
    expect(screen.queryByText('bucket-1')).toBeNull();
    fireEvent.changeText(screen.getByPlaceholderText('Search buckets'), 'zzz');
    expect(screen.getByText('No results')).toBeTruthy();
  });

  it('shows a retryable error instead of an empty list when storage fails', () => {
    const props = listProps({ providers: [], loadError: 'Keychain locked' });
    render(
      <UIProvider>
        <ProviderList {...props} />
      </UIProvider>
    );
    expect(screen.getByText("Couldn't read your buckets")).toBeTruthy();
    expect(screen.queryByText('Connect your first bucket')).toBeNull();
    fireEvent.press(screen.getByText('Try Again'));
    expect(props.onRetryLoad).toHaveBeenCalled();
    // Adding now would overwrite the unread Keychain list.
    fireEvent.press(screen.getByLabelText('Add Bucket'));
    expect(props.onAdd).not.toHaveBeenCalled();
  });
});

describe('ProviderForm (add / edit)', () => {
  jest.setTimeout(20000);
  beforeEach(() => mockedList.mockReset());

  function renderForm(overrides: Partial<React.ComponentProps<typeof ProviderForm>> = {}) {
    const props = {
      visible: true,
      existing: [] as S3Provider[],
      onCancel: jest.fn(),
      onSave: jest.fn(() => Promise.resolve()),
      ...overrides,
    };
    render(
      <UIProvider>
        <ProviderForm {...props} />
      </UIProvider>
    );
    return props;
  }

  async function chooseMinio() {
    fireEvent.press(screen.getByTestId('provider-select'));
    await wait(400);
    fireEvent.changeText(screen.getByPlaceholderText('Search providers'), 'min');
    fireEvent.press(screen.getByText('MinIO'));
    await wait(400);
  }

  it('validates required fields without testing the connection', async () => {
    const props = renderForm();
    await wait(400);
    fireEvent.press(screen.getByTestId('connection-submit'));
    expect(screen.getByText('Choose a region.')).toBeTruthy();
    expect(screen.getByText('Enter the bucket name.')).toBeTruthy();
    expect(screen.getByText('Enter the secret key.')).toBeTruthy();
    expect(mockedList).not.toHaveBeenCalled();
    expect(props.onSave).not.toHaveBeenCalled();
  });

  it('tests then saves a pasted MinIO connection in the stored shape', async () => {
    mockedList.mockResolvedValue([]);
    const props = renderForm();
    await wait(400);
    await chooseMinio();
    fireEvent.changeText(screen.getByLabelText('Server'), 'https://127.0.0.1:9100/');
    fireEvent.changeText(screen.getByTestId('bucket-input'), '  demo-bucket ');
    fireEvent.changeText(screen.getByTestId('access-key-input'), ' S3RVER\n');
    fireEvent.changeText(screen.getByTestId('secret-key-input'), 'S3RVER ');
    await act(async () => {
      fireEvent.press(screen.getByTestId('connection-submit'));
    });
    await wait(50);
    expect(mockedList).toHaveBeenCalledTimes(1);
    expect(mockedList.mock.calls[0][1]).toBe('demo-bucket');
    expect(props.onSave).toHaveBeenCalledTimes(1);
    const saved = (props.onSave as jest.Mock).mock.calls[0][0] as S3Provider;
    expect(saved).toMatchObject({
      name: 'MinIO - demo-bucket',
      type: 'minio',
      endpoint: 'https://127.0.0.1:9100',
      accessKey: 'S3RVER',
      secretKey: 'S3RVER',
      customEndpoint: '127.0.0.1:9100',
    });
    expect(saved.region).toBeUndefined();
    expect(typeof saved.id).toBe('string');
  });

  it('keeps what was typed and explains a failed test', async () => {
    mockedList.mockRejectedValue(
      Object.assign(new Error('The specified bucket does not exist'), {
        name: 'NoSuchBucket',
        $metadata: { httpStatusCode: 404 },
      })
    );
    const props = renderForm();
    await wait(400);
    await chooseMinio();
    fireEvent.changeText(screen.getByLabelText('Server'), 'minio.local:9000');
    fireEvent.changeText(screen.getByTestId('bucket-input'), 'nope-bucket');
    fireEvent.changeText(screen.getByTestId('access-key-input'), 'key');
    fireEvent.changeText(screen.getByTestId('secret-key-input'), 'secret');
    await act(async () => {
      fireEvent.press(screen.getByTestId('connection-submit'));
    });
    await wait(50);
    expect(screen.getByText('Bucket not found')).toBeTruthy();
    expect(screen.getByText('No bucket with this name here.')).toBeTruthy();
    expect(screen.getByDisplayValue('nope-bucket')).toBeTruthy();
    expect(props.onSave).not.toHaveBeenCalled();
  });

  it('refuses a duplicate before testing', async () => {
    renderForm({ existing: [demo] });
    await wait(400);
    await chooseMinio();
    fireEvent.changeText(screen.getByLabelText('Server'), '127.0.0.1:9100');
    fireEvent.changeText(screen.getByTestId('bucket-input'), 'demo-bucket');
    fireEvent.changeText(screen.getByTestId('access-key-input'), 'S3RVER');
    fireEvent.changeText(screen.getByTestId('secret-key-input'), 'S3RVER');
    fireEvent.press(screen.getByTestId('connection-submit'));
    expect(screen.getByText('Already added')).toBeTruthy();
    expect(mockedList).not.toHaveBeenCalled();
  });

  it('edits an existing connection, keeping its id', async () => {
    mockedList.mockResolvedValue([]);
    const props = renderForm({ initial: paris, existing: [demo, paris], onRemove: jest.fn() });
    await wait(400);
    expect(screen.getByText('Edit Bucket')).toBeTruthy();
    expect(screen.getByDisplayValue('photos')).toBeTruthy();
    expect(screen.getByText('Remove from App')).toBeTruthy();
    fireEvent.changeText(screen.getByTestId('bucket-input'), 'photos-2024');
    await act(async () => {
      fireEvent.press(screen.getByTestId('connection-submit'));
    });
    await wait(50);
    expect(props.onSave).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'p2', name: 'AWS - photos-2024', region: 'eu-west-3' })
    );
  });

  it('closes without testing when an edit changes nothing', async () => {
    const props = renderForm({ initial: paris, existing: [paris] });
    await wait(400);
    fireEvent.press(screen.getByTestId('connection-submit'));
    expect(props.onCancel).toHaveBeenCalled();
    expect(mockedList).not.toHaveBeenCalled();
  });

  it('no longer offers Azure for a new bucket', async () => {
    renderForm({ existing: [azure] });
    await wait(400);
    expect(screen.queryByTestId('retired-provider')).toBeNull();
    // The only saved connection is an Azure one: nothing worth copying settings from.
    expect(screen.queryByText('Copy Settings')).toBeNull();
    fireEvent.press(screen.getByTestId('provider-select'));
    await wait(400);
    fireEvent.changeText(screen.getByPlaceholderText('Search providers'), 'blob');
    expect(screen.queryByText('Azure')).toBeNull();
    fireEvent.changeText(screen.getByPlaceholderText('Search providers'), 'min');
    expect(screen.getByText('MinIO')).toBeTruthy();
  });

  it('opens an Azure connection saved by an older version, explains it and lets it be removed', async () => {
    const onRemove = jest.fn();
    renderForm({ initial: azure, existing: [azure, paris], onRemove });
    await wait(400);
    expect(screen.getByText('Edit Bucket')).toBeTruthy();
    expect(screen.getByTestId('retired-provider')).toBeTruthy();
    expect(screen.getByText('Azure can’t be opened from this app')).toBeTruthy();
    expect(screen.getByDisplayValue('reports')).toBeTruthy();
    expect(screen.getByDisplayValue('acct')).toBeTruthy();
    fireEvent.press(screen.getByText('Remove from App'));
    await wait(400);
    fireEvent.press(screen.getByText('Remove'));
    expect(onRemove).toHaveBeenCalledWith(azure);
    await wait(400);
  });
});

describe('Settings', () => {
  it('shows the real version and offers to remove every bucket', () => {
    const onRemoveAll = jest.fn();
    render(
      <UIProvider>
        <Settings onBack={jest.fn()} appVersion="26.5.1" connectionCount={3} onRemoveAll={onRemoveAll} />
      </UIProvider>
    );
    expect(screen.getByText('26.5.1')).toBeTruthy();
    fireEvent.press(screen.getByText('Remove All Buckets'));
    expect(onRemoveAll).toHaveBeenCalled();
  });

  it('hides the data section without buckets', () => {
    render(
      <UIProvider>
        <Settings onBack={jest.fn()} appVersion="26.5.1" connectionCount={0} onRemoveAll={jest.fn()} />
      </UIProvider>
    );
    expect(screen.queryByText('Remove All Buckets')).toBeNull();
  });
});

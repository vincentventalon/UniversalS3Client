import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { ClipboardProvider } from '../../../context/ClipboardContext';
import * as s3 from '../../../services/s3Service';
import type { S3Object, S3Provider } from '../../../types';
import { UIProvider } from '../../../ui';
import ProviderDetails from '../../ProviderDetails';

jest.mock('@aws-sdk/client-s3', () => ({}));
jest.mock('@aws-sdk/lib-storage', () => ({}));
jest.mock('@aws-sdk/s3-request-presigner', () => ({}));
jest.mock('@react-native-community/netinfo', () =>
  jest.requireActual('@react-native-community/netinfo/jest/netinfo-mock.js')
);
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(() => Promise.resolve(true)) }));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('expo-image-picker', () => ({}));
jest.mock('../../ObjectDetails', () => {
  const { Text } = jest.requireActual('react-native');
  return function MockObjectDetails({ object }: { object: { name: string } }) {
    return <Text>Details of {object.name}</Text>;
  };
});
jest.mock('../../../services/s3Service', () => ({
  extractBucketName: jest.requireActual('../../../services/s3Service').extractBucketName,
  listBucketObjects: jest.fn(),
  getSignedObjectUrl: jest.fn(() => Promise.resolve('https://example.com/x.png')),
  createEmptyObject: jest.fn(() => Promise.resolve()),
  deleteObject: jest.fn(() => Promise.resolve()),
  deleteFolder: jest.fn(() => Promise.resolve()),
  renameFile: jest.fn(() => Promise.resolve()),
  renameFolder: jest.fn(() => Promise.resolve()),
  copyFile: jest.fn(() => Promise.resolve()),
  copyFolder: jest.fn(() => Promise.resolve()),
  copyFileCrossBucket: jest.fn(() => Promise.resolve()),
  copyFolderCrossBucket: jest.fn(() => Promise.resolve()),
  uploadFile: jest.fn(() => Promise.resolve()),
}));

const mocked = s3 as jest.Mocked<typeof s3>;

const provider: S3Provider = {
  id: 'p1',
  name: 'MinIO - demo-bucket',
  type: 'minio',
  endpoint: 'https://127.0.0.1:9100',
  accessKey: 'k',
  secretKey: 's',
};

function file(name: string, size = 10): S3Object {
  return { key: name, name, isFolder: false, size, lastModified: new Date(2026, 0, 1), fullPath: name };
}
function folder(name: string): S3Object {
  return { key: `${name}/`, name, isFolder: true, size: 0, lastModified: null, fullPath: `${name}/` };
}

const wait = (ms: number) =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
/** An ActionSheet runs its action once closed: exit animation + the iOS Modal dismissal fallback. */
const sheetClosed = () => wait(900);

function renderBrowser() {
  const onBack = jest.fn();
  render(
    <UIProvider colorScheme="light">
      <ClipboardProvider>
        <ProviderDetails provider={provider} onBack={onBack} />
      </ClipboardProvider>
    </UIProvider>
  );
  return { onBack };
}

describe('ProviderDetails (bucket browser)', () => {
  jest.setTimeout(20000);

  afterEach(async () => {
    // Let running animations (toasts, sheets) settle inside act, then unmount.
    await wait(50);
    act(() => screen.unmount());
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mocked.listBucketObjects.mockResolvedValue([file('b.txt', 2048), folder('photos'), file('a.txt'), folder('docs')]);
  });

  it('lists folders first, summarises and filters the folder', async () => {
    renderBrowser();
    await wait(50);
    expect(mocked.listBucketObjects).toHaveBeenCalledWith(provider, 'demo-bucket', '');
    expect(screen.getByText('4 items · 2 KB')).toBeTruthy();
    const names = screen.getAllByText(/^(docs|photos|a\.txt|b\.txt)$/).map((n) => n.props.children);
    expect(names).toEqual(['docs', 'photos', 'a.txt', 'b.txt']);

    fireEvent.changeText(screen.getByLabelText('Search in this folder'), 'B.TX');
    expect(screen.getByText('1 of 4 items')).toBeTruthy();
    expect(screen.queryByText('a.txt')).toBeNull();
  });

  it('opens a folder, shows the path, and goes back up', async () => {
    renderBrowser();
    await wait(50);
    mocked.listBucketObjects.mockResolvedValueOnce([file('photos/x.png')].map((o) => ({ ...o, name: 'x.png' })));
    fireEvent.press(screen.getByTestId('file-row-photos/'));
    await wait(50);
    expect(mocked.listBucketObjects).toHaveBeenLastCalledWith(provider, 'demo-bucket', 'photos/');
    expect(screen.getByLabelText('Go to demo-bucket')).toBeTruthy();
    expect(screen.getByText('x.png')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Back to demo-bucket'));
    await wait(50);
    // The root comes back from cache at once.
    expect(screen.getByText('b.txt')).toBeTruthy();
  });

  it('creates a folder for real (a "name/" marker) and validates the name', async () => {
    renderBrowser();
    await wait(50);
    fireEvent.press(screen.getByTestId('add-button'));
    await wait(400);
    fireEvent.press(screen.getByText('New Folder'));
    await sheetClosed();
    const field = screen.getByLabelText('New Folder');
    fireEvent.changeText(field, 'photos');
    expect(screen.getByText('An item named “photos” already exists here.')).toBeTruthy();
    fireEvent.changeText(field, 'a/b');
    expect(screen.getByText('A name can’t contain “/”.')).toBeTruthy();
    fireEvent.changeText(field, 'Été 2026');
    fireEvent.press(screen.getByText('Create'));
    await wait(400);
    expect(mocked.createEmptyObject).toHaveBeenCalledWith(provider, 'demo-bucket', 'Été 2026/');
  });

  it('deletes a file after a confirmation that names it', async () => {
    renderBrowser();
    await wait(50);
    fireEvent.press(screen.getByLabelText('More actions for a.txt'));
    await wait(400);
    fireEvent.press(screen.getByText('Delete'));
    await sheetClosed();
    expect(screen.getByText('Delete “a.txt”?')).toBeTruthy();
    fireEvent.press(screen.getAllByText('Delete').pop()!);
    await wait(400);
    expect(mocked.deleteObject).toHaveBeenCalledWith(provider, 'demo-bucket', 'a.txt');
    expect(screen.getByText('“a.txt” deleted')).toBeTruthy();
  });

  it('renames with the base name kept and the key rebuilt in the folder', async () => {
    renderBrowser();
    await wait(50);
    fireEvent.press(screen.getByLabelText('More actions for b.txt'));
    await wait(400);
    fireEvent.press(screen.getByText('Rename'));
    await sheetClosed();
    const field = screen.getByLabelText('Rename File');
    expect(field.props.value).toBe('b.txt');
    fireEvent.changeText(field, 'a.txt');
    expect(screen.getByText('An item named “a.txt” already exists here.')).toBeTruthy();
    fireEvent.changeText(field, 'c.txt');
    fireEvent.press(screen.getAllByText('Rename').pop()!);
    await wait(400);
    expect(mocked.renameFile).toHaveBeenCalledWith(provider, 'demo-bucket', 'b.txt', 'c.txt');
  });

  it('selects several items and copies them for pasting', async () => {
    renderBrowser();
    await wait(50);
    fireEvent.press(screen.getByTestId('more-button'));
    await wait(400);
    fireEvent.press(screen.getByText('Select'));
    await sheetClosed();
    expect(screen.getByText('Select Items')).toBeTruthy();
    fireEvent.press(screen.getByText('Select All'));
    expect(screen.getByText('4 Selected')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Copy'));
    await wait(50);
    expect(screen.getByTestId('clipboard-card')).toBeTruthy();
    expect(screen.getByText('2 files and 2 folders')).toBeTruthy();
  });

  it('shows a plain-language error with retry', async () => {
    mocked.listBucketObjects.mockRejectedValueOnce(
      Object.assign(new Error('Access Denied'), { name: 'AccessDenied', $metadata: { httpStatusCode: 403 } })
    );
    renderBrowser();
    await wait(50);
    expect(screen.getByText('Access denied')).toBeTruthy();
    fireEvent.press(screen.getByText('Try Again'));
    await wait(50);
    expect(screen.getByText('b.txt')).toBeTruthy();
  });

  it('long-press opens the item actions', async () => {
    renderBrowser();
    await wait(50);
    fireEvent(screen.getByTestId('file-row-a.txt'), 'longPress');
    await wait(400);
    expect(screen.getByText('Get Info')).toBeTruthy();
    expect(screen.getByText('Copy Path')).toBeTruthy();
  });

  it('says when only the first page of a huge folder is shown', async () => {
    mocked.listBucketObjects.mockResolvedValue(Array.from({ length: 1000 }, (_, i) => file(`f${i}.txt`)));
    renderBrowser();
    await wait(50);
    expect(screen.getByText('First 1,000 items shown')).toBeTruthy();
  });

  it('opens a file in the details screen', async () => {
    renderBrowser();
    await wait(50);
    fireEvent.press(screen.getByTestId('file-row-a.txt'));
    expect(screen.getByText('Details of a.txt')).toBeTruthy();
  });
});

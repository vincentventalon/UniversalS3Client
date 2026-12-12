import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { copyFile, deleteObject, listBucketObjects } from '../../../services/s3Service';
import type { S3Object, S3Provider } from '../../../types';
import { UIProvider } from '../../../ui';
import CsvViewer from '../../CsvViewer';
import JsonViewer from '../../JsonViewer';
import ObjectDetails from '../../ObjectDetails';
import TextViewer from '../../TextViewer';
import YamlViewer from '../../YamlViewer';

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));
jest.mock('../../../services/s3Service', () => ({
  getSignedObjectUrl: jest.fn(async (_p: unknown, _b: string, key: string) => `https://s3.test/${key}`),
  getObjectUrl: jest.fn((_p: unknown, bucket: string, key: string) => `https://s3.test/${bucket}/${key}`),
  uploadFile: jest.fn(async () => undefined),
  copyFile: jest.fn(async () => undefined),
  deleteObject: jest.fn(async () => undefined),
  listBucketObjects: jest.fn(async () => []),
}));

const files: Record<string, { body: string; type: string } | undefined> = {};
function serve(key: string, body: string, type = 'text/plain') {
  files[key] = { body, type };
}

beforeEach(() => {
  jest.clearAllMocks();
  for (const k of Object.keys(files)) delete files[k];
  global.fetch = jest.fn(async (url: string) => {
    const key = decodeURIComponent(String(url).replace('https://s3.test/', ''));
    const file = files[key];
    const headers = { get: (h: string) => (h.toLowerCase() === 'content-type' ? (file?.type ?? null) : null) };
    if (!file) {
      return { ok: false, status: 404, headers, text: async () => '<Error><Code>NoSuchKey</Code></Error>' };
    }
    return { ok: true, status: 200, headers, text: async () => file.body };
  }) as unknown as typeof fetch;
});

const provider: S3Provider = {
  id: 'p',
  name: 'MinIO - demo-bucket',
  type: 'minio',
  endpoint: 'https://s3.test',
  accessKey: 'k',
  secretKey: 's',
};
const obj = (key: string, size = 100): S3Object => ({
  key,
  name: key.split('/').pop() ?? key,
  size,
  lastModified: new Date(2026, 11, 12, 13, 27),
  isFolder: false,
  fullPath: key,
});

const flush = (ms = 20) =>
  act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });

type Instance = ReturnType<typeof screen.UNSAFE_root.findAll>[number];

/** Jest has no layout pass: give every measured view a phone-sized frame so lists render. */
async function layout() {
  const measured = screen.UNSAFE_root.findAll((n: Instance) => typeof n.props.onLayout === 'function');
  await act(async () => {
    measured.forEach((n: Instance) =>
      n.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 800 } } })
    );
  });
}

function wrap(node: React.ReactElement) {
  return render(<UIProvider colorScheme="light">{node}</UIProvider>);
}

describe('viewers', () => {
  jest.setTimeout(20000);

  it('shows text with line numbers and line count', async () => {
    serve('README.txt', 'Hello\nLine two\n');
    wrap(<TextViewer provider={provider} bucketName="b" object={obj('README.txt')} onBack={jest.fn()} />);
    await flush();
    await layout();
    expect(screen.getByText('Hello')).toBeTruthy();
    expect(screen.getByText('2 lines · 15 bytes')).toBeTruthy();
  });

  it('guards big files and offers a partial load', async () => {
    wrap(<TextViewer provider={provider} bucketName="b" object={obj('big.log', 5 * 1024 * 1024)} onBack={jest.fn()} />);
    await flush();
    expect(screen.getByText('This file is 5 MB')).toBeTruthy();
    expect(screen.getByText('Show First 512 KB')).toBeTruthy();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('renders a JSON tree', async () => {
    serve('a.json', '{"name":"demo","list":[1,2]}', 'application/json');
    wrap(<JsonViewer provider={provider} bucketName="b" object={obj('a.json')} onBack={jest.fn()} />);
    await flush();
    expect(screen.getByText('Tree')).toBeTruthy();
    expect(screen.getByLabelText('"name": "demo"')).toBeTruthy();
    expect(screen.getByLabelText('"list": 2 items')).toBeTruthy();
  });

  it('locates a JSON error and falls back to the text', async () => {
    serve('broken.json', '{"oops": [1, 2,', 'application/json');
    wrap(<JsonViewer provider={provider} bucketName="b" object={obj('broken.json')} onBack={jest.fn()} />);
    await flush();
    expect(screen.getByText('This isn’t valid JSON')).toBeTruthy();
    expect(screen.getByText(/^Line 1, column 16:/)).toBeTruthy();
    expect(screen.queryByText('Tree')).toBeNull();
  });

  it('locates a YAML error', async () => {
    serve('broken.yml', 'a: [1, 2\n  b: : :\n');
    wrap(<YamlViewer provider={provider} bucketName="b" object={obj('broken.yml')} onBack={jest.fn()} />);
    await flush();
    expect(screen.getByText(/^Line 2, column 4:/)).toBeTruthy();
  });

  it('shows a CSV table with quoted commas, and the empty state', async () => {
    serve('d.csv', 'id,name\n0,"Name, 0"\n1,"Name, 1"\n', 'text/csv');
    const { unmount } = wrap(<CsvViewer provider={provider} bucketName="b" object={obj('d.csv')} onBack={jest.fn()} />);
    await flush();
    await layout();
    expect(screen.getByText('2 rows · 2 columns')).toBeTruthy();
    expect(screen.getByText('Name, 1')).toBeTruthy();
    unmount();
    serve('e.csv', '', 'text/csv');
    wrap(<CsvViewer provider={provider} bucketName="b" object={obj('e.csv', 0)} onBack={jest.fn()} />);
    await flush();
    expect(screen.getByText('This CSV file is empty')).toBeTruthy();
  });

  it('shows a plain-language error with retry', async () => {
    wrap(<TextViewer provider={provider} bucketName="b" object={obj('gone.txt')} onBack={jest.fn()} />);
    await flush();
    expect(screen.getByText('File not found')).toBeTruthy();
    expect(screen.getByText('Try Again')).toBeTruthy();
  });
});

describe('ObjectDetails', () => {
  jest.setTimeout(20000);

  it('shows metadata, an excerpt and the content type', async () => {
    serve('config/app.json', '{\n  "name": "demo"\n}', 'application/json');
    wrap(
      <ObjectDetails
        provider={provider}
        bucketName="demo-bucket"
        object={obj('config/app.json', 2063)}
        onBack={jest.fn()}
      />
    );
    await flush();
    expect(screen.getByText('app.json')).toBeTruthy();
    expect(screen.getByText('JSON · 2 KB')).toBeTruthy();
    expect(screen.getByText('2,063 bytes')).toBeTruthy();
    expect(screen.getByText('application/json')).toBeTruthy();
    expect(screen.getByText('View JSON')).toBeTruthy();
    expect(screen.getByText('config/app.json')).toBeTruthy();
  });

  it('renames (copy then delete), then reports the change', async () => {
    serve('data/été.pdf', '%PDF', 'application/pdf');
    const onChanged = jest.fn();
    wrap(
      <ObjectDetails
        provider={provider}
        bucketName="demo-bucket"
        object={obj('data/été.pdf', 4)}
        onBack={jest.fn()}
        onObjectChanged={onChanged}
      />
    );
    await flush();
    fireEvent.press(screen.getByTestId('rename-row'));
    await flush();
    fireEvent.changeText(screen.getByDisplayValue('été.pdf'), 'août.pdf');
    fireEvent.press(screen.getAllByText('Rename').pop()!);
    await flush(400);
    expect(listBucketObjects).toHaveBeenCalledWith(provider, 'demo-bucket', 'data/');
    expect(copyFile).toHaveBeenCalledWith(provider, 'demo-bucket', 'data/été.pdf', 'data/août.pdf');
    expect(deleteObject).toHaveBeenCalledWith(provider, 'demo-bucket', 'data/été.pdf');
    expect(onChanged).toHaveBeenCalledWith(expect.objectContaining({ type: 'renamed', previousKey: 'data/été.pdf' }));
    expect(screen.getByText('août.pdf')).toBeTruthy();
  });

  it('refuses a name that already exists', async () => {
    serve('data/a.txt', 'x');
    (listBucketObjects as jest.Mock).mockResolvedValueOnce([obj('data/b.txt')]);
    wrap(
      <ObjectDetails provider={provider} bucketName="demo-bucket" object={obj('data/a.txt', 1)} onBack={jest.fn()} />
    );
    await flush();
    fireEvent.press(screen.getByTestId('rename-row'));
    await flush();
    fireEvent.changeText(screen.getByDisplayValue('a.txt'), 'b.txt');
    fireEvent.press(screen.getAllByText('Rename').pop()!);
    await flush();
    expect(screen.getByText('“b.txt” already exists in this folder. Choose another name.')).toBeTruthy();
    expect(copyFile).not.toHaveBeenCalled();
  });

  it('deletes after confirmation and goes back', async () => {
    serve('a.txt', 'x');
    const onBack = jest.fn();
    wrap(<ObjectDetails provider={provider} bucketName="demo-bucket" object={obj('a.txt', 1)} onBack={onBack} />);
    await flush();
    fireEvent.press(screen.getByTestId('delete-row'));
    await flush();
    expect(screen.getByText('Delete “a.txt”?')).toBeTruthy();
    fireEvent.press(screen.getByText('Delete'));
    // The dialog closes, then onClosed fires (500 ms fallback on iOS / web) and the screen goes back.
    await flush(300); // delete resolves, the dialog is asked to close
    await flush(300); // exit animation
    await flush(700); // onClosed fallback, then toast + back
    expect(deleteObject).toHaveBeenCalledWith(provider, 'demo-bucket', 'a.txt');
    expect(onBack).toHaveBeenCalled();
  });
});

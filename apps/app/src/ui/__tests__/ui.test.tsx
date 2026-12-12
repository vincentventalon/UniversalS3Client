import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { getTheme } from '../../theme';
import { GalleryApp } from '../__dev__/Gallery';
import { DialogProvider, useDialog } from '../Dialog';
import { getFileIconName, getFileKind } from '../fileKind';
import { getGridColumns } from '../layout';
import { filterOptions } from '../SelectField';
import { ToastApi, ToastProvider, useToast } from '../Toast';

const wait = (ms: number) =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });

describe('fileKind', () => {
  it('classifies objects by extension, folders first', () => {
    expect(getFileKind('photos', true)).toBe('folder');
    expect(getFileKind('IMG_1.HEIC')).toBe('image');
    expect(getFileKind('clip.mov')).toBe('video');
    expect(getFileKind('song.flac')).toBe('audio');
    expect(getFileKind('backup.tar.gz')).toBe('archive');
    expect(getFileKind('config.yml')).toBe('code');
    expect(getFileKind('data.json')).toBe('code');
    expect(getFileKind('report.pdf')).toBe('document');
    expect(getFileKind('table.csv')).toBe('document');
    expect(getFileKind('notes.txt')).toBe('document');
    expect(getFileKind('README')).toBe('other');
  });

  it('refines document glyphs', () => {
    expect(getFileIconName('report.pdf')).toBe('file-pdf-box');
    expect(getFileIconName('table.csv')).toBe('file-table-outline');
    expect(getFileIconName('photos', true)).toBe('folder');
  });
});

describe('layout helpers', () => {
  it('fills the width with whole columns', () => {
    expect(getGridColumns(343, 100, 8)).toEqual({ columns: 3, itemWidth: 109 });
    expect(getGridColumns(80, 100, 8).columns).toBe(1);
  });

  it('filters options ignoring case and accents', () => {
    const options = [
      { value: 'sa-east-1', label: 'sa-east-1', description: 'São Paulo' },
      { value: 'eu-west-3', label: 'eu-west-3', description: 'Paris' },
    ];
    expect(filterOptions(options, 'sao').map((o) => o.value)).toEqual(['sa-east-1']);
    expect(filterOptions(options, 'PARIS').map((o) => o.value)).toEqual(['eu-west-3']);
    expect(filterOptions(options, '  ')).toHaveLength(2);
  });
});

describe('theme', () => {
  it('raises surfaces in dark elevated scope only', () => {
    expect(getTheme('light', true).colors.surface).toBe(getTheme('light').colors.surface);
    expect(getTheme('dark', true).colors.surface).not.toBe(getTheme('dark').colors.surface);
    expect(getTheme('dark')).toBe(getTheme('dark'));
  });
});

describe('primitives render', () => {
  jest.setTimeout(20000);

  it.each(['light', 'dark'] as const)('renders the gallery in %s', (scheme) => {
    render(<GalleryApp initialScheme={scheme} />);
    expect(screen.getByText('Buckets')).toBeTruthy();
    expect(screen.getByText('Connections')).toBeTruthy();
    expect(screen.getByText('This folder is empty')).toBeTruthy();
    expect(screen.getByLabelText('Add connection')).toBeTruthy();
  });

  it('opens a sheet and an action sheet', async () => {
    render(<GalleryApp initialScheme="light" />);
    fireEvent.press(screen.getByLabelText('Add connection'));
    await wait(400);
    expect(screen.getByText('Add Connection')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Settings'));
    await wait(400);
    expect(screen.getByText('Share Link')).toBeTruthy();
  });

  it('shows a toast with its action, then auto-dismisses it', async () => {
    let toast: ToastApi | null = null;
    function Probe() {
      toast = useToast();
      return null;
    }
    render(
      <ToastProvider>
        <Probe />
      </ToastProvider>
    );
    const onUndo = jest.fn();
    act(() => {
      toast!.show({ message: 'Saved', duration: 150, action: { label: 'Undo', onPress: onUndo } });
    });
    expect(screen.getByText('Saved')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Undo'));
    expect(onUndo).toHaveBeenCalledTimes(1);
    act(() => {
      toast!.info('Copied', { duration: 100 });
    });
    expect(screen.getByText('Copied')).toBeTruthy();
    await wait(300); // timer fires, dismissal flushes when act() ends
    await wait(400); // exit animation runs and unmounts the toast
    expect(screen.queryByText('Copied')).toBeNull();
  });

  it('resolves an imperative confirm after the dialog has closed', async () => {
    let api: { confirm: (o: { title: string }) => Promise<boolean> } | null = null;
    function Probe() {
      api = useDialog();
      return null;
    }
    render(
      <DialogProvider>
        <Probe />
      </DialogProvider>
    );
    let result: boolean | undefined;
    await act(async () => {
      api!.confirm({ title: 'Delete it?' }).then((v) => (result = v));
    });
    expect(screen.getByText('Delete it?')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('OK'));
    await wait(800);
    expect(result).toBe(true);
    expect(screen.queryByText('Delete it?')).toBeNull();
  });

  it('shows the secure field toggle and validation message', () => {
    render(<GalleryApp initialScheme="dark" />);
    expect(screen.getAllByText('Secret key is required').length).toBeGreaterThan(0);
    expect(screen.getAllByLabelText('Show').length).toBeGreaterThan(0);
  });
});

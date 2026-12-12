import React, { useCallback, useMemo, useRef, useState } from 'react';
import { PixelRatio, View } from 'react-native';
import type { S3Object, S3Provider } from '../types';
import {
  ActionSheetAction,
  Banner,
  Button,
  Card,
  HeaderButton,
  IconButton,
  makeStyles,
  Sheet,
  space,
  Text,
  TextField,
  useScreenLayout,
} from '../ui';
import { cellKey, CsvTable } from './viewers/CsvTable';
import {
  applyCsvEdits,
  CsvTable as CsvData,
  filterRows,
  isNumericColumn,
  measureColumnWidths,
  parseCsv,
  serializeCsv,
} from './viewers/csv';
import { formatBytes } from './viewers/format';
import { SearchAccessory } from './viewers/SearchAccessory';
import { useObjectContent, utf8ByteLength } from './viewers/useObjectContent';
import { editDisabledReason, useCopy, useEditSession } from './viewers/useViewerChrome';
import { ViewerScaffold } from './viewers/ViewerScaffold';

export interface CsvViewerProps {
  provider: S3Provider;
  bucketName: string;
  object: S3Object;
  onBack: () => void;
  backLabel?: string;
  /** Called after the file was saved from the editor, with its new size in bytes. */
  onSaved?: (size: number) => void;
}

const DELIMITER_NAMES: Record<string, string> = {
  ',': 'Comma-separated',
  ';': 'Semicolon-separated',
  '\t': 'Tab-separated',
  '|': 'Pipe-separated',
};

const EMPTY_TABLE: CsvData = {
  headers: [],
  rows: [],
  delimiter: ',',
  lineEnding: '\n',
  trailingNewline: false,
  unterminatedQuote: false,
};

/** Applies pending cell edits to a copy of the table (the parsed table is never mutated). */
function applyEdits(table: CsvData, edits: Map<string, string>): CsvData {
  if (edits.size === 0) return table;
  const headers = table.headers.slice();
  const rows = table.rows.slice();
  edits.forEach((value, key) => {
    const [r, c] = key.split(':').map(Number);
    if (r < 0) headers[c] = value;
    else {
      if (rows[r] === table.rows[r]) rows[r] = table.rows[r].slice();
      rows[r][c] = value;
    }
  });
  return { ...table, headers, rows };
}

/** CSV viewer: real table (sticky header, both-way scroll, virtualised), row filter, cell details, cell editing. */
function CsvViewer({ provider, bucketName, object, onBack, backLabel, onSaved }: CsvViewerProps) {
  const s = useStyles();
  const content = useObjectContent(provider, bucketName, object);
  const { state } = content;
  const ready = state.status === 'ready';
  const text = ready ? state.text : '';
  const { bottomInset } = useScreenLayout();
  const copy = useCopy();

  const table = useMemo(() => (ready ? parseCsv(text) : EMPTY_TABLE), [ready, text]);
  const fontScale = Math.min(PixelRatio.getFontScale(), 2);
  const widths = useMemo(
    () =>
      measureColumnWidths(table.headers, table.rows, {
        charWidth: 8.8 * fontScale,
        headerCharWidth: 7.8 * fontScale,
        max: 280 * Math.min(fontScale, 1.4),
      }),
    [table, fontScale]
  );
  const numeric = useMemo(() => table.headers.map((_, c) => isNumericColumn(table.rows, c)), [table]);

  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const [edits, setEdits] = useState<Map<string, string>>(() => new Map());
  const [editing, setEditing] = useState(false);
  const display = useMemo(() => applyEdits(table, edits), [table, edits]);
  const visible = useMemo(() => filterRows(display.rows, searching ? query : ''), [display.rows, searching, query]);

  // Cell sheet
  const [cell, setCell] = useState<{ row: number; col: number } | null>(null);
  const [cellOpen, setCellOpen] = useState(false);
  const [cellDraft, setCellDraft] = useState('');
  // Copy once the sheet is gone: toasts are drawn under open modals.
  const afterSheet = useRef<(() => void) | null>(null);
  const cellValue = (row: number, col: number) =>
    edits.get(cellKey(row, col)) ?? (row < 0 ? table.headers[col] : (table.rows[row]?.[col] ?? ''));
  const openCell = useCallback(
    (row: number, col: number) => {
      setCell({ row, col });
      setCellDraft(edits.get(cellKey(row, col)) ?? (row < 0 ? table.headers[col] : (table.rows[row]?.[col] ?? '')));
      setCellOpen(true);
    },
    [edits, table]
  );
  const commitCell = () => {
    if (!cell) return;
    const original = cell.row < 0 ? table.headers[cell.col] : (table.rows[cell.row]?.[cell.col] ?? '');
    setEdits((prev) => {
      const next = new Map(prev);
      if (cellDraft === original) next.delete(cellKey(cell.row, cell.col));
      else next.set(cellKey(cell.row, cell.col), cellDraft);
      return next;
    });
    setCellOpen(false);
  };

  const session = useEditSession({
    name: object.name,
    dirty: editing && edits.size > 0,
    save: async () => {
      const out = applyCsvEdits(table, edits);
      await content.save(out);
      onSaved?.(utf8ByteLength(out));
    },
    onDone: () => {
      setEditing(false);
      setEdits(new Map());
    },
  });
  const editBlocked = ready ? editDisabledReason(state.partial, state.size) : null;

  const columnName = (col: number) => display.headers[col] || `Column ${col + 1}`;
  const rowAsCsv = (row: number) =>
    serializeCsv({ ...display, headers: display.headers, rows: [display.rows[row]], trailingNewline: false })
      .split(display.lineEnding)
      .slice(1)
      .join(display.lineEnding);

  const menuActions: ActionSheetAction[] = [
    { label: 'Copy CSV', icon: 'content-copy', onPress: () => copy(text, 'CSV') },
    {
      label: 'Edit Cells',
      icon: 'pencil-outline',
      disabled: !!editBlocked,
      onPress: () => {
        setSearching(false);
        setEditing(true);
      },
    },
  ];

  const filtered = searching && query.trim().length > 0;
  const rowWord = (n: number) => `${n.toLocaleString()} ${n === 1 ? 'row' : 'rows'}`;
  let subtitle: string | undefined;
  if (ready) {
    subtitle = editing
      ? edits.size === 0
        ? 'Tap a cell to change it'
        : `${edits.size} ${edits.size === 1 ? 'change' : 'changes'}`
      : `${rowWord(table.rows.length)} · ${table.headers.length} ${table.headers.length === 1 ? 'column' : 'columns'}`;
  }

  let banner: React.ReactNode = null;
  if (ready && table.unterminatedQuote && !state.partial) {
    banner = (
      <Banner
        variant="bar"
        tone="warning"
        message="A quoted field is never closed, so the last rows may be merged into one cell."
      />
    );
  }

  const cellTitle = cell ? (cell.row < 0 ? 'Column Name' : columnName(cell.col)) : '';

  return (
    <ViewerScaffold
      object={object}
      content={content}
      subtitle={subtitle}
      onBack={onBack}
      backLabel={backLabel}
      isEmpty={ready && table.headers.length === 0}
      empty={{
        icon: 'table-off',
        title: 'This CSV file is empty',
        message: `“${object.name}” has no rows or columns${state.status === 'ready' && state.size > 0 ? ' (only blank lines)' : ''}.`,
      }}
      headerRight={
        <IconButton
          icon="magnify"
          accessibilityLabel={searching ? 'Close Filter' : 'Filter Rows'}
          selected={searching}
          onPress={() => {
            setSearching((v) => !v);
            setQuery('');
          }}
        />
      }
      menuActions={menuActions}
      menuMessage={[DELIMITER_NAMES[table.delimiter], ready ? formatBytes(state.size) : null, editBlocked]
        .filter(Boolean)
        .join(' · ')}
      accessory={
        searching && !editing ? (
          <SearchAccessory
            query={query}
            onChangeQuery={setQuery}
            onClose={() => setSearching(false)}
            total={visible.length}
            placeholder="Filter rows"
            filterLabel={filtered ? `${visible.length.toLocaleString()} of ${rowWord(table.rows.length)}` : undefined}
          />
        ) : undefined
      }
      banner={banner}
      editing={
        editing
          ? {
              subtitle,
              canSave: edits.size > 0,
              saving: session.saving,
              onCancel: session.cancel,
              onSave: session.commit,
            }
          : undefined
      }
      testID="csv-viewer"
    >
      <CsvTable
        headers={table.headers}
        rows={table.rows}
        visible={visible}
        widths={widths}
        numeric={numeric}
        query={filtered ? query : ''}
        edits={edits}
        onCellPress={openCell}
        bottomInset={bottomInset}
        emptyMessage={
          table.rows.length === 0
            ? 'There are no rows under the header.'
            : filtered
              ? `No rows contain “${query.trim()}”.`
              : undefined
        }
      />
      <Sheet
        visible={cellOpen}
        onDismiss={() => setCellOpen(false)}
        onClosed={() => {
          const run = afterSheet.current;
          afterSheet.current = null;
          run?.();
        }}
        title={cellTitle}
        headerLeft={editing ? <HeaderButton title="Cancel" onPress={() => setCellOpen(false)} /> : undefined}
        headerRight={
          editing ? (
            <HeaderButton title="Done" emphasized onPress={commitCell} />
          ) : (
            <HeaderButton title="Done" emphasized onPress={() => setCellOpen(false)} />
          )
        }
        footer={
          !editing && cell ? (
            <View style={s.footer}>
              <Button
                title="Copy Value"
                icon="content-copy"
                variant="secondary"
                style={s.flex}
                onPress={() => {
                  const text = cellValue(cell.row, cell.col);
                  afterSheet.current = () => copy(text, 'Value');
                  setCellOpen(false);
                }}
              />
              {cell.row >= 0 ? (
                <Button
                  title="Copy Row"
                  icon="table-row"
                  variant="secondary"
                  style={s.flex}
                  onPress={() => {
                    const text = rowAsCsv(cell.row);
                    afterSheet.current = () => copy(text, 'Row');
                    setCellOpen(false);
                  }}
                />
              ) : null}
            </View>
          ) : undefined
        }
      >
        {cell ? (
          editing ? (
            <TextField
              value={cellDraft}
              onChangeText={setCellDraft}
              label={cell.row < 0 ? `Column ${cell.col + 1}` : `Row ${cell.row + 1}`}
              multiline
              autoFocus
              autoCapitalize="none"
              autoCorrect={false}
              clearable
              helper={cell.row < 0 ? 'The name in the header row.' : `Column “${columnName(cell.col)}”.`}
            />
          ) : (
            <>
              <Text variant="footnote" color="secondary" style={s.caption}>
                {cell.row < 0
                  ? `Column ${cell.col + 1} of ${display.headers.length}`
                  : `Row ${cell.row + 1} of ${display.rows.length}`}
              </Text>
              <Card>
                <Text variant="body" selectable color={cellValue(cell.row, cell.col) ? 'primary' : 'secondary'}>
                  {cellValue(cell.row, cell.col) || 'Empty cell'}
                </Text>
              </Card>
            </>
          )
        ) : null}
      </Sheet>
    </ViewerScaffold>
  );
}

const useStyles = makeStyles(() => ({
  footer: {
    flexDirection: 'row',
    gap: space.md,
  },
  flex: {
    flex: 1,
  },
  caption: {
    paddingHorizontal: space.lg,
    marginBottom: space.xs + 2,
  },
}));

export default CsvViewer;

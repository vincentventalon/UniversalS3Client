import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { S3Object, S3Provider } from '../types';
import { ActionSheetAction, IconButton, useScreenLayout } from '../ui';
import { CodeView, CodeViewHandle } from './viewers/CodeView';
import { formatBytes } from './viewers/format';
import { RawEditor } from './viewers/RawEditor';
import { SearchAccessory } from './viewers/SearchAccessory';
import { expandTabs, findMatches, splitLines } from './viewers/textSearch';
import type { Language } from './viewers/tokenize';
import { tokenizerFor } from './viewers/tokenize';
import { useObjectContent, utf8ByteLength } from './viewers/useObjectContent';
import { editDisabledReason, useCopy, useEditSession, useMatchCursor } from './viewers/useViewerChrome';
import { ViewerScaffold } from './viewers/ViewerScaffold';

export interface TextViewerProps {
  provider: S3Provider;
  bucketName: string;
  object: S3Object;
  onBack: () => void;
  backLabel?: string;
  /** Called after the file was saved from the editor, with its new size in bytes. */
  onSaved?: (size: number) => void;
  /** Syntax colouring of the text (default plain). */
  language?: Language;
}

const MATCH_LIMIT = 5000;

/** Plain-text viewer: line numbers, wrap toggle, find with next / previous, copy, edit and save. */
function TextViewer({ provider, bucketName, object, onBack, backLabel, onSaved, language = 'plain' }: TextViewerProps) {
  const content = useObjectContent(provider, bucketName, object);
  const { state } = content;
  const text = state.status === 'ready' ? state.text : '';
  const lines = useMemo(() => splitLines(text).map(expandTabs), [text]);
  const { bottomInset } = useScreenLayout();
  const copy = useCopy();

  const [wrap, setWrap] = useState(true);
  const [lineNumbers, setLineNumbers] = useState(true);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const codeRef = useRef<CodeViewHandle>(null);
  const tokenizer = tokenizerFor(language);

  const matches = useMemo(
    () => (searching && query ? findMatches(lines, query, MATCH_LIMIT) : []),
    [lines, query, searching]
  );
  const cursor = useMatchCursor(matches.length, matches);
  const currentMatch = matches[cursor.current];

  useEffect(() => {
    if (!currentMatch) return;
    // After a wrap / line-number toggle the rows change: wait for the new layout.
    const t = setTimeout(() => codeRef.current?.scrollToLine(currentMatch.line, currentMatch.start), 50);
    return () => clearTimeout(t);
  }, [currentMatch, wrap, lineNumbers]);

  const session = useEditSession({
    name: object.name,
    dirty: editing && draft !== text,
    save: async () => {
      await content.save(draft);
      onSaved?.(utf8ByteLength(draft));
    },
    onDone: () => setEditing(false),
  });

  const startEditing = useCallback(() => {
    setSearching(false);
    setDraft(text);
    setEditing(true);
  }, [text]);

  const ready = state.status === 'ready';
  const editBlocked = ready ? editDisabledReason(state.partial, state.size) : null;

  const menuActions: ActionSheetAction[] = [
    {
      label: wrap ? 'Turn Off Line Wrap' : 'Wrap Long Lines',
      icon: wrap ? 'wrap-disabled' : 'wrap',
      onPress: () => setWrap((w) => !w),
    },
    {
      label: lineNumbers ? 'Hide Line Numbers' : 'Show Line Numbers',
      icon: 'format-list-numbered',
      onPress: () => setLineNumbers((v) => !v),
    },
    { label: 'Copy All Text', icon: 'content-copy', onPress: () => copy(text, 'Text') },
    {
      label: 'Edit',
      icon: 'pencil-outline',
      disabled: !!editBlocked,
      onPress: startEditing,
    },
  ];

  const lineCount = lines.length;
  const subtitle = ready
    ? `${state.partial ? 'First ' : ''}${lineCount.toLocaleString()} ${lineCount === 1 ? 'line' : 'lines'} · ${formatBytes(state.size)}`
    : undefined;

  return (
    <ViewerScaffold
      object={object}
      content={content}
      subtitle={subtitle}
      onBack={onBack}
      backLabel={backLabel}
      isEmpty={ready && text.length === 0 && !editing}
      empty={{
        icon: 'file-document-outline',
        title: 'This file is empty',
        message: `“${object.name}” has no content yet.`,
        action: editBlocked ? undefined : { label: 'Add Text', icon: 'pencil-outline', onPress: startEditing },
      }}
      headerRight={
        <IconButton
          icon="magnify"
          accessibilityLabel={searching ? 'Close Find' : 'Find in File'}
          selected={searching}
          onPress={() => {
            setSearching((v) => !v);
            setQuery('');
          }}
        />
      }
      menuActions={menuActions}
      menuMessage={editBlocked ?? undefined}
      accessory={
        searching ? (
          <SearchAccessory
            query={query}
            onChangeQuery={setQuery}
            onClose={() => setSearching(false)}
            total={matches.length}
            current={cursor.current}
            capped={matches.length >= MATCH_LIMIT}
            onNext={cursor.next}
            onPrevious={cursor.previous}
          />
        ) : undefined
      }
      editing={
        editing
          ? { canSave: draft !== text, saving: session.saving, onCancel: session.cancel, onSave: session.commit }
          : undefined
      }
      testID="text-viewer"
    >
      {editing ? (
        <RawEditor value={draft} onChangeText={setDraft} accessibilityLabel={`Contents of ${object.name}`} />
      ) : (
        <CodeView
          ref={codeRef}
          lines={lines}
          tokenizer={tokenizer}
          wrap={wrap}
          lineNumbers={lineNumbers}
          matches={matches}
          currentMatch={cursor.current}
          bottomInset={bottomInset}
        />
      )}
    </ViewerScaffold>
  );
}

export default TextViewer;

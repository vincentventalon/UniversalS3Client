import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import type { S3Object, S3Provider } from '../../types';
import {
  ActionSheet,
  ActionSheetAction,
  Banner,
  IconButton,
  makeStyles,
  SegmentedControl,
  space,
  useScreenLayout,
} from '../../ui';
import { CodeView, CodeViewHandle } from './CodeView';
import { formatBytes } from './format';
import { parseJson, ParseErrorInfo } from './jsonLocate';
import { RawEditor } from './RawEditor';
import { SearchAccessory } from './SearchAccessory';
import { expandTabs, findMatches, splitLines } from './textSearch';
import { tokenizerFor } from './tokenize';
import {
  buildTree,
  collapseAll,
  defaultCollapsed,
  expandTo,
  isContainer,
  nodeValue,
  pathOf,
  searchTree,
  visibleRows,
} from './tree';
import { TreeView, TreeViewHandle } from './TreeView';
import { useObjectContent, utf8ByteLength } from './useObjectContent';
import { editDisabledReason, useCopy, useEditSession, useMatchCursor } from './useViewerChrome';
import { ViewerScaffold } from './ViewerScaffold';
import { dumpYaml, parseYaml } from './yamlParse';

export interface StructuredViewerProps {
  provider: S3Provider;
  bucketName: string;
  object: S3Object;
  onBack: () => void;
  backLabel?: string;
  onSaved?: (size: number) => void;
  language: 'json' | 'yaml';
}

type Parsed = { ok: true; value: unknown; documents: number } | { ok: false; error: ParseErrorInfo };

function parse(text: string, language: 'json' | 'yaml'): Parsed {
  if (language === 'yaml') return parseYaml(text);
  const r = parseJson(text);
  return r.ok ? { ok: true, value: r.value, documents: 1 } : r;
}

/** Minified JSON (one or two very long lines) is shown formatted in the Text tab. */
function isMinified(text: string): boolean {
  if (text.length < 300) return false;
  const firstBreak = text.indexOf('\n');
  return firstBreak < 0 || firstBreak > 300;
}

const MATCH_LIMIT = 5000;
const LABEL = { json: 'JSON', yaml: 'YAML' } as const;

/** JSON and YAML viewer: collapsible tree, text with syntax colours, find, located parse errors, edit. */
export function StructuredViewer({
  provider,
  bucketName,
  object,
  onBack,
  backLabel,
  onSaved,
  language,
}: StructuredViewerProps) {
  const s = useStyles();
  const content = useObjectContent(provider, bucketName, object);
  const { state } = content;
  const ready = state.status === 'ready';
  const text = ready ? state.text : '';
  const { bottomInset } = useScreenLayout();
  const copy = useCopy();
  const tokenizer = tokenizerFor(language);

  const blank = ready && text.trim().length === 0;
  const parsed = useMemo<Parsed | null>(
    () => (ready && !blank ? parse(text, language) : null),
    [ready, blank, text, language]
  );
  const tree = useMemo(() => (parsed?.ok ? buildTree(parsed.value) : null), [parsed]);

  const [collapsed, setCollapsed] = useState<Set<number>>(() => new Set());
  useEffect(() => {
    if (tree) setCollapsed(defaultCollapsed(tree));
  }, [tree]);

  const [mode, setMode] = useState<'tree' | 'text'>('tree');
  const viewMode = parsed?.ok ? mode : 'text';
  const [wrap, setWrap] = useState(true);
  const [lineNumbers, setLineNumbers] = useState(true);

  const formatted = useMemo(() => {
    if (language === 'json' && parsed?.ok && isMinified(text)) {
      try {
        return JSON.stringify(parsed.value, null, 2);
      } catch {
        return text;
      }
    }
    return text;
  }, [language, parsed, text]);
  const lines = useMemo(() => splitLines(formatted).map(expandTabs), [formatted]);

  // Find
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const treeMatches = useMemo(
    () =>
      searching && viewMode === 'tree' && tree && query.trim() ? searchTree(tree, query).slice(0, MATCH_LIMIT) : [],
    [searching, viewMode, tree, query]
  );
  const textMatches = useMemo(
    () => (searching && viewMode === 'text' && query ? findMatches(lines, query, MATCH_LIMIT) : []),
    [searching, viewMode, lines, query]
  );
  const total = viewMode === 'tree' ? treeMatches.length : textMatches.length;
  const cursor = useMatchCursor(total, viewMode === 'tree' ? treeMatches : textMatches);
  const currentNode = viewMode === 'tree' ? treeMatches[cursor.current] : undefined;
  const currentTextMatch = viewMode === 'text' ? textMatches[cursor.current] : undefined;

  const treeRef = useRef<TreeViewHandle>(null);
  const codeRef = useRef<CodeViewHandle>(null);

  // The current tree match is revealed by opening its ancestors for as long as it is current;
  // the user's own folds are kept and come back when the search moves on or closes.
  const [forcedNode, setForcedNode] = useState<number | null>(null);
  const pendingScroll = useRef<number | null>(null);
  useEffect(() => {
    setForcedNode(currentNode ?? null);
    if (currentNode !== undefined) pendingScroll.current = currentNode;
  }, [currentNode]);
  const effectiveCollapsed = useMemo(
    () => (tree && forcedNode !== null ? expandTo(tree, collapsed, forcedNode) : collapsed),
    [tree, collapsed, forcedNode]
  );
  const rows = useMemo(() => (tree ? visibleRows(tree, effectiveCollapsed) : []), [tree, effectiveCollapsed]);
  useEffect(() => {
    const target = pendingScroll.current;
    // Wait for the render where the match's ancestors are open.
    if (target === null || forcedNode !== target) return;
    const row = rows.indexOf(target);
    if (row < 0) return;
    pendingScroll.current = null;
    const t = setTimeout(() => treeRef.current?.scrollToRow(row), 30);
    return () => clearTimeout(t);
  }, [rows, forcedNode]);
  useEffect(() => {
    if (!currentTextMatch) return;
    const t = setTimeout(() => codeRef.current?.scrollToLine(currentTextMatch.line, currentTextMatch.start), 50);
    return () => clearTimeout(t);
  }, [currentTextMatch, wrap, lineNumbers]);

  // A parse error: jump to its line once the text is laid out.
  const parseError = parsed && !parsed.ok ? parsed.error : null;
  useEffect(() => {
    if (!parseError) return;
    const t = setTimeout(() => codeRef.current?.scrollToLine(parseError.line - 1, parseError.column - 1, false), 250);
    return () => clearTimeout(t);
  }, [parseError]);

  // Edit
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [draftError, setDraftError] = useState<ParseErrorInfo | null>(null);
  useEffect(() => {
    if (!editing) return;
    const t = setTimeout(() => {
      if (draft.trim().length === 0) return setDraftError(null);
      const r = parse(draft, language);
      setDraftError(r.ok ? null : r.error);
    }, 300);
    return () => clearTimeout(t);
  }, [draft, editing, language]);

  const session = useEditSession({
    name: object.name,
    dirty: editing && draft !== text,
    save: async () => {
      await content.save(draft);
      onSaved?.(utf8ByteLength(draft));
    },
    onDone: () => setEditing(false),
  });
  const editBlocked = ready ? editDisabledReason(state.partial, state.size) : null;
  const startEditing = () => {
    setSearching(false);
    setDraft(text);
    setDraftError(parseError);
    setEditing(true);
  };

  // Long-press actions on a tree row
  const [nodeTarget, setNodeTarget] = useState<number | null>(null);
  const [nodeSheetOpen, setNodeSheetOpen] = useState(false);
  const openNodeActions = useCallback((index: number) => {
    setNodeTarget(index);
    setNodeSheetOpen(true);
  }, []);
  const copyNode = useCallback(
    (index: number) => {
      if (!tree || !parsed?.ok) return;
      const node = tree.nodes[index];
      const value = nodeValue(parsed.value, tree, index);
      let out: string;
      if (isContainer(node)) out = language === 'json' ? JSON.stringify(value, null, 2) : dumpYaml(value);
      else if (value instanceof Date) out = value.toISOString();
      else out = typeof value === 'string' ? value : String(value);
      copy(out, 'Value');
    },
    [tree, parsed, language, copy]
  );
  const toggle = useCallback(
    (index: number) => {
      // Fold from what is on screen (search may have opened nodes), then stop forcing.
      const next = new Set(effectiveCollapsed);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      setCollapsed(next);
      setForcedNode(null);
    },
    [effectiveCollapsed]
  );

  const menuActions: ActionSheetAction[] = [];
  if (viewMode === 'tree' && tree) {
    menuActions.push(
      {
        label: 'Expand All',
        icon: 'unfold-more-horizontal',
        onPress: () => {
          setCollapsed(new Set());
          setForcedNode(null);
        },
      },
      {
        label: 'Collapse All',
        icon: 'unfold-less-horizontal',
        onPress: () => {
          setCollapsed(collapseAll(tree));
          setForcedNode(null);
        },
      }
    );
  } else {
    menuActions.push(
      {
        label: wrap ? 'Turn Off Line Wrap' : 'Wrap Long Lines',
        icon: wrap ? 'wrap-disabled' : 'wrap',
        onPress: () => setWrap((w) => !w),
      },
      {
        label: lineNumbers ? 'Hide Line Numbers' : 'Show Line Numbers',
        icon: 'format-list-numbered',
        onPress: () => setLineNumbers((v) => !v),
      }
    );
  }
  menuActions.push(
    { label: `Copy ${LABEL[language]}`, icon: 'content-copy', onPress: () => copy(text, LABEL[language]) },
    { label: 'Edit', icon: 'pencil-outline', disabled: !!editBlocked, onPress: startEditing }
  );

  let subtitle: string | undefined;
  if (ready) {
    const docs = parsed?.ok && parsed.documents > 1 ? `${parsed.documents} documents · ` : '';
    subtitle = `${LABEL[language]} · ${docs}${formatBytes(state.size)}`;
  }

  const errorBanner = (error: ParseErrorInfo, title: string) => (
    <Banner
      variant="bar"
      tone="error"
      title={title}
      message={`Line ${error.line}, column ${error.column}: ${error.message}`}
      action={
        editing
          ? undefined
          : { label: 'Show', onPress: () => codeRef.current?.scrollToLine(error.line - 1, error.column - 1) }
      }
    />
  );

  let banner: React.ReactNode = null;
  if (editing) {
    if (draftError) banner = errorBanner(draftError, `Fix this to save the ${LABEL[language]}`);
  } else if (parseError) {
    banner = errorBanner(parseError, `This isn’t valid ${LABEL[language]}`);
  } else if (tree?.truncated) {
    banner = (
      <Banner
        variant="bar"
        tone="warning"
        message="This document is very large: the tree shows its first 250,000 values. Use the Text tab to see everything."
      />
    );
  }

  const accessory =
    parsed?.ok || searching ? (
      <View style={s.accessory}>
        {parsed?.ok ? (
          <SegmentedControl
            options={[
              { value: 'tree', label: 'Tree', icon: 'file-tree-outline' },
              { value: 'text', label: 'Text', icon: 'code-braces' },
            ]}
            value={mode}
            onChange={(m) => setMode(m)}
          />
        ) : null}
        {searching ? (
          <SearchAccessory
            query={query}
            onChangeQuery={setQuery}
            onClose={() => setSearching(false)}
            total={total}
            current={cursor.current}
            capped={total >= MATCH_LIMIT}
            onNext={cursor.next}
            onPrevious={cursor.previous}
            placeholder={viewMode === 'tree' ? 'Find keys and values' : 'Find'}
          />
        ) : null}
      </View>
    ) : undefined;

  return (
    <ViewerScaffold
      object={object}
      content={content}
      subtitle={subtitle}
      onBack={onBack}
      backLabel={backLabel}
      isEmpty={blank && !editing}
      empty={{
        icon: 'code-braces',
        title: 'This file is empty',
        message: `“${object.name}” has no content yet.`,
        action: editBlocked
          ? undefined
          : { label: `Add ${LABEL[language]}`, icon: 'pencil-outline', onPress: startEditing },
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
      accessory={editing ? undefined : accessory}
      banner={banner}
      editing={
        editing
          ? {
              canSave: draft !== text && !draftError && draft.trim().length > 0,
              saving: session.saving,
              onCancel: session.cancel,
              onSave: session.commit,
            }
          : undefined
      }
      testID={`${language}-viewer`}
    >
      {editing ? (
        <RawEditor value={draft} onChangeText={setDraft} accessibilityLabel={`Contents of ${object.name}`} />
      ) : viewMode === 'tree' && tree ? (
        <TreeView
          ref={treeRef}
          tree={tree}
          rows={rows}
          collapsed={effectiveCollapsed}
          onToggle={toggle}
          onLongPress={openNodeActions}
          language={language}
          query={searching ? query.trim() : ''}
          currentNode={currentNode}
          multiDocument={parsed?.ok && parsed.documents > 1}
          bottomInset={bottomInset}
        />
      ) : (
        <CodeView
          ref={codeRef}
          lines={lines}
          tokenizer={tokenizer}
          wrap={wrap}
          lineNumbers={lineNumbers}
          matches={textMatches}
          currentMatch={cursor.current}
          errorLine={parseError ? parseError.line - 1 : undefined}
          bottomInset={bottomInset}
        />
      )}
      <ActionSheet
        visible={nodeSheetOpen}
        onDismiss={() => setNodeSheetOpen(false)}
        title={tree && nodeTarget !== null ? pathOf(tree, nodeTarget) : undefined}
        actions={
          nodeTarget === null || !tree
            ? []
            : [
                { label: 'Copy Value', icon: 'content-copy', onPress: () => copyNode(nodeTarget) },
                { label: 'Copy Path', icon: 'code-tags', onPress: () => copy(pathOf(tree, nodeTarget), 'Path') },
              ]
        }
      />
    </ViewerScaffold>
  );
}

const useStyles = makeStyles(() => ({
  accessory: {
    gap: space.sm,
  },
}));

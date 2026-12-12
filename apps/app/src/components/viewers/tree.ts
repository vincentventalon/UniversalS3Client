/**
 * Flat, preorder tree of a parsed JSON / YAML value, so a FlatList can render
 * only the visible rows. A node's subtree is the contiguous range
 * [index + 1, end). Pure: tested in __tests__/tree.test.ts.
 */

export type TreeValueType = 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null' | 'date' | 'other';

export interface TreeNode {
  index: number;
  parent: number; // -1 for the root
  depth: number;
  /** Object key, array index, or null for the root. */
  key: string | number | null;
  type: TreeValueType;
  /** Display text of a primitive ("42", "true", the string itself, an ISO date). */
  text: string;
  /** Number of direct children (containers). */
  childCount: number;
  /** End of the subtree (exclusive). */
  end: number;
}

export interface Tree {
  nodes: TreeNode[];
  /** Stopped at maxNodes: the document is shown partially. */
  truncated: boolean;
}

function typeOf(value: unknown): TreeValueType {
  if (value === null || value === undefined) return 'null';
  if (Array.isArray(value)) return 'array';
  if (value instanceof Date) return 'date';
  switch (typeof value) {
    case 'string':
      return 'string';
    case 'number':
    case 'bigint':
      return 'number';
    case 'boolean':
      return 'boolean';
    case 'object':
      return 'object';
    default:
      return 'other';
  }
}

function primitiveText(value: unknown, type: TreeValueType): string {
  switch (type) {
    case 'null':
      return 'null';
    case 'date':
      return Number.isNaN((value as Date).getTime()) ? String(value) : (value as Date).toISOString();
    case 'string':
      return value as string;
    case 'other':
      if (value instanceof Uint8Array) return `<${value.length} bytes of binary data>`;
      return String(value);
    default:
      return String(value);
  }
}

/** Builds the flat tree. Iterative, so very deep documents can't overflow the stack. */
export function buildTree(root: unknown, maxNodes = 250_000): Tree {
  const nodes: TreeNode[] = [];
  let truncated = false;
  // Stack of frames: a value to emit, then a marker to close its subtree.
  type Frame =
    | { kind: 'value'; value: unknown; key: string | number | null; parent: number; depth: number }
    | { kind: 'close'; index: number };
  const stack: Frame[] = [{ kind: 'value', value: root, key: null, parent: -1, depth: 0 }];
  while (stack.length > 0) {
    const frame = stack.pop()!;
    if (frame.kind === 'close') {
      nodes[frame.index].end = nodes.length;
      continue;
    }
    if (nodes.length >= maxNodes) {
      truncated = true;
      continue;
    }
    const type = typeOf(frame.value);
    const index = nodes.length;
    const node: TreeNode = {
      index,
      parent: frame.parent,
      depth: frame.depth,
      key: frame.key,
      type,
      text: '',
      childCount: 0,
      end: index + 1,
    };
    nodes.push(node);
    if (type === 'object') {
      const entries = Object.keys(frame.value as object);
      node.childCount = entries.length;
      stack.push({ kind: 'close', index });
      for (let k = entries.length - 1; k >= 0; k--) {
        const key = entries[k];
        stack.push({
          kind: 'value',
          value: (frame.value as Record<string, unknown>)[key],
          key,
          parent: index,
          depth: frame.depth + 1,
        });
      }
    } else if (type === 'array') {
      const arr = frame.value as unknown[];
      node.childCount = arr.length;
      stack.push({ kind: 'close', index });
      for (let k = arr.length - 1; k >= 0; k--) {
        stack.push({ kind: 'value', value: arr[k], key: k, parent: index, depth: frame.depth + 1 });
      }
    } else {
      node.text = primitiveText(frame.value, type);
    }
  }
  return { nodes, truncated };
}

export function isContainer(node: TreeNode): boolean {
  return node.type === 'object' || node.type === 'array';
}

/**
 * Default collapsed set: small documents open fully; bigger ones show the
 * first `openDepth` levels; very long arrays stay closed beyond the root.
 */
export function defaultCollapsed(tree: Tree, { fullOpenLimit = 400, openDepth = 2 } = {}): Set<number> {
  const collapsed = new Set<number>();
  if (tree.nodes.length <= fullOpenLimit) return collapsed;
  for (const node of tree.nodes) {
    if (!isContainer(node) || node.childCount === 0) continue;
    if (node.depth >= openDepth - 1 && node.depth > 0) collapsed.add(node.index);
    else if (node.depth > 0 && node.childCount > 200) collapsed.add(node.index);
  }
  return collapsed;
}

/** Indices of the rows to show, skipping the subtrees of collapsed containers. */
export function visibleRows(tree: Tree, collapsed: Set<number>): number[] {
  const out: number[] = [];
  const { nodes } = tree;
  let i = 0;
  while (i < nodes.length) {
    out.push(i);
    const node = nodes[i];
    i = collapsed.has(i) && isContainer(node) ? node.end : i + 1;
  }
  return out;
}

/** Copy of `collapsed` with every ancestor of `index` expanded. */
export function expandTo(tree: Tree, collapsed: Set<number>, index: number): Set<number> {
  let changed = false;
  const next = new Set(collapsed);
  let p = tree.nodes[index]?.parent ?? -1;
  while (p >= 0) {
    if (next.delete(p)) changed = true;
    p = tree.nodes[p].parent;
  }
  return changed ? next : collapsed;
}

/** Every container collapsed except the root. */
export function collapseAll(tree: Tree): Set<number> {
  const s = new Set<number>();
  for (const node of tree.nodes) if (isContainer(node) && node.depth > 0 && node.childCount > 0) s.add(node.index);
  return s;
}

const IDENT = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

/** JSONPath-like path of a node: `users[3].email`, `["key with space"]`. */
export function pathOf(tree: Tree, index: number): string {
  const chain: (string | number)[] = [];
  let i = index;
  while (i >= 0 && tree.nodes[i].parent >= 0) {
    chain.unshift(tree.nodes[i].key as string | number);
    i = tree.nodes[i].parent;
  }
  let out = '';
  for (const k of chain) {
    if (typeof k === 'number') out += `[${k}]`;
    else if (IDENT.test(k)) out += out ? `.${k}` : k;
    else out += `[${JSON.stringify(k)}]`;
  }
  return out || '(root)';
}

/** Nodes whose key or primitive value contains the query (case-insensitive), in document order. */
export function searchTree(tree: Tree, query: string): number[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const out: number[] = [];
  for (const node of tree.nodes) {
    const keyText = node.key === null ? '' : String(node.key);
    if (keyText.toLowerCase().includes(q) || (!isContainer(node) && node.text.toLowerCase().includes(q))) {
      out.push(node.index);
    }
  }
  return out;
}

/** "3 keys", "1 item", "Empty". */
export function containerSummary(node: TreeNode): string {
  if (node.childCount === 0) return node.type === 'array' ? '[ ]' : '{ }';
  const noun =
    node.type === 'array' ? (node.childCount === 1 ? 'item' : 'items') : node.childCount === 1 ? 'key' : 'keys';
  return `${node.childCount} ${noun}`;
}

/** Plain value to copy for a node: JSON for containers and strings in JSON mode, raw text otherwise. */
export function nodeValue(root: unknown, tree: Tree, index: number): unknown {
  const path: (string | number)[] = [];
  let i = index;
  while (i >= 0 && tree.nodes[i].parent >= 0) {
    path.unshift(tree.nodes[i].key as string | number);
    i = tree.nodes[i].parent;
  }
  let v: unknown = root;
  for (const k of path) v = (v as Record<string | number, unknown>)[k];
  return v;
}

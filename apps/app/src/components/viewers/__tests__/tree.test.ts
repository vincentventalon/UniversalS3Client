import {
  buildTree,
  collapseAll,
  containerSummary,
  defaultCollapsed,
  expandTo,
  pathOf,
  searchTree,
  visibleRows,
} from '../tree';

const doc = {
  name: 'demo',
  nested: { list: [1, 2], deep: { a: { b: 'x' } } },
  users: [{ id: 0, email: 'u0@x' }],
  'odd key': null,
};

describe('buildTree', () => {
  it('flattens in document order with subtree ranges', () => {
    const tree = buildTree(doc);
    const n = tree.nodes;
    expect(n[0]).toMatchObject({ type: 'object', childCount: 4, end: n.length });
    expect(n[1]).toMatchObject({ key: 'name', type: 'string', text: 'demo', depth: 1 });
    const nested = n.find((x) => x.key === 'nested')!;
    expect(n.slice(nested.index + 1, nested.end).every((x) => x.depth > nested.depth)).toBe(true);
  });
  it('handles primitives, dates and very deep nesting without recursion', () => {
    expect(buildTree(42).nodes).toEqual([expect.objectContaining({ type: 'number', text: '42' })]);
    expect(buildTree(new Date('2026-01-02T03:04:05Z')).nodes[0].text).toBe('2026-01-02T03:04:05.000Z');
    let deep: unknown = 'leaf';
    for (let i = 0; i < 20000; i++) deep = [deep];
    expect(buildTree(deep).nodes).toHaveLength(20001);
  });
  it('stops at maxNodes and says so', () => {
    const t = buildTree(
      Array.from({ length: 100 }, (_, i) => i),
      10
    );
    expect(t.truncated).toBe(true);
    expect(t.nodes).toHaveLength(10);
    expect(t.nodes[0].end).toBe(10);
  });
});

describe('collapse and reveal', () => {
  const tree = buildTree(doc);
  const idx = (key: string) => tree.nodes.find((x) => x.key === key)!.index;

  it('hides the subtree of collapsed containers', () => {
    const all = visibleRows(tree, new Set());
    expect(all).toHaveLength(tree.nodes.length);
    const rows = visibleRows(tree, new Set([idx('nested')]));
    expect(rows).toContain(idx('nested'));
    expect(rows).not.toContain(idx('list'));
  });
  it('expands the ancestors of a node, and returns the same set when nothing changes', () => {
    const collapsed = collapseAll(tree);
    const b = idx('b');
    const next = expandTo(tree, collapsed, b);
    expect(visibleRows(tree, next)).toContain(b);
    expect(expandTo(tree, new Set(), b)).toEqual(new Set());
    const unchanged = new Set<number>();
    expect(expandTo(tree, unchanged, b)).toBe(unchanged);
  });
  it('opens small documents fully and big ones to two levels', () => {
    expect(defaultCollapsed(tree).size).toBe(0);
    const big = buildTree({ a: Array.from({ length: 300 }, (_, i) => ({ i, v: [i] })) });
    const collapsed = defaultCollapsed(big);
    expect(collapsed.has(1)).toBe(true); // "a" (300 items) stays closed
  });
});

describe('paths, search and summaries', () => {
  const tree = buildTree(doc);
  it('builds readable paths', () => {
    const email = tree.nodes.find((x) => x.key === 'email')!.index;
    expect(pathOf(tree, email)).toBe('users[0].email');
    const odd = tree.nodes.find((x) => x.key === 'odd key')!.index;
    expect(pathOf(tree, odd)).toBe('["odd key"]');
    expect(pathOf(tree, 0)).toBe('(root)');
  });
  it('finds keys and values, case-insensitively', () => {
    const hits = searchTree(tree, 'U0@').map((i) => tree.nodes[i].key);
    expect(hits).toEqual(['email']);
    expect(searchTree(tree, 'NESTED').map((i) => tree.nodes[i].key)).toEqual(['nested']);
    expect(searchTree(tree, ' ')).toEqual([]);
  });
  it('summarises containers', () => {
    const n = tree.nodes;
    expect(containerSummary(n.find((x) => x.key === 'list')!)).toBe('2 items');
    expect(containerSummary(n.find((x) => x.key === 'deep')!)).toBe('1 key');
    expect(containerSummary(buildTree([]).nodes[0])).toBe('[ ]');
  });
});

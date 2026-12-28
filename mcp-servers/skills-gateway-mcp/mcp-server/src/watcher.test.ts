/**
 * Tests for incremental re-indexing: `reindexPaths` folding changed paths into
 * an existing index, the debounced `fs.watch` wrapper, and the live index view
 * the server serves from.
 *
 * The watcher tests are real: a temp tree, real `fs.watch`, real filesystem
 * events. They wait for the event instead of assuming it is instantaneous.
 *
 * @module
 */
import { test, type TestContext } from 'node:test';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, renameSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import {
  buildIndex,
  digestFor,
  kindForPath,
  reindexPaths,
  type IndexFile,
} from './index-builder.js';
import { startIndexWatcher, watchablePath } from './watcher.js';
import { GatewayView } from './index.js';
import { searchEntries } from './search.js';

function fixture(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'skills-gateway-watch-'));
  for (const [rel, body] of Object.entries(files)) {
    const full = join(root, rel);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, body);
  }
  return root;
}

/** Poll until `predicate` is true or the deadline passes. */
async function waitFor(predicate: () => boolean, timeoutMs = 4_000): Promise<void> {
  const deadline = performance.now() + timeoutMs;
  while (performance.now() < deadline) {
    if (predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  assert.ok(predicate(), `watch condition timed out after ${timeoutMs}ms`);
}

// ── Path classification ─────────────────────────────────────────────────────

test('kindForPath identifies numbered skills and the three fixed trees', () => {
  assert.equal(kindForPath('05-architecture-and-stack/SKILL.md'), 'skill');
  assert.equal(kindForPath('05-architecture-and-stack/references/x.md'), 'skill');
  assert.equal(kindForPath('rules/code-style.md'), 'rule');
  assert.equal(kindForPath('agents/architect.md'), 'agent');
  assert.equal(kindForPath('commands/deploy.md'), 'command');
  assert.equal(kindForPath('mcp-servers/x/README.md'), null);
  assert.equal(kindForPath('README.md'), null);
});

test('watchablePath drops noise and keeps directories and markdown', () => {
  assert.equal(watchablePath('rules/code-style.md'), 'rules/code-style.md');
  assert.equal(watchablePath('./rules/code-style.md'), 'rules/code-style.md');
  assert.equal(watchablePath('30-new-skill'), '30-new-skill');
  assert.equal(watchablePath('rules/node_modules/x.md'), null);
  assert.equal(watchablePath('rules/.hidden/x.md'), null);
  assert.equal(watchablePath('mcp-servers/skills-gateway-mcp/package-lock.json'), null);
  assert.equal(watchablePath(null), null);
});

// ── Incremental folding ─────────────────────────────────────────────────────

test('reindexPaths adds one new rule without disturbing the others', () => {
  const root = fixture({
    'rules/alpha.md': '---\nname: alpha\ndescription: first rule\n---\n# Alpha\n',
    'rules/beta.md': '---\nname: beta\ndescription: second rule\n---\n# Beta\n',
  });
  try {
    const before = buildIndex(root);
    assert.equal(before.entries.length, 2);
    writeFileSync(join(root, 'rules/gamma.md'), '---\nname: gamma\ndescription: third rule\n---\n# Gamma\n');
    const result = reindexPaths(root, before, ['rules/gamma.md']);
    assert.equal(result.mode, 'incremental');
    assert.equal(result.touched, 1);
    assert.equal(result.index.entries.length, 3);
    assert.ok(result.index.entries.some((e) => e.name === 'gamma' && e.kind === 'rule'));
    // Untouched entries keep their identity (same object, not a re-read).
    assert.equal(result.index.entries.find((e) => e.name === 'alpha'), before.entries.find((e) => e.name === 'alpha'));
    assert.notEqual(result.index.digest, before.digest);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('reindexPaths replaces a modified entry', () => {
  const root = fixture({ 'rules/alpha.md': '---\nname: alpha\ndescription: old words\n---\n# Alpha\n' });
  try {
    const before = buildIndex(root);
    writeFileSync(join(root, 'rules/alpha.md'), '---\nname: alpha\ndescription: brand new words\n---\n# Alpha\n');
    const result = reindexPaths(root, before, ['rules/alpha.md']);
    assert.equal(result.mode, 'incremental');
    const entry = result.index.entries.find((e) => e.name === 'alpha');
    assert.ok(entry);
    assert.match(entry!.description, /brand new words/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('reindexPaths drops an entry whose file was deleted', () => {
  const root = fixture({
    'rules/alpha.md': '---\nname: alpha\n---\n# Alpha\n',
    'rules/beta.md': '---\nname: beta\n---\n# Beta\n',
  });
  try {
    const before = buildIndex(root);
    unlinkSync(join(root, 'rules/beta.md'));
    const result = reindexPaths(root, before, ['rules/beta.md']);
    assert.equal(result.mode, 'incremental');
    assert.deepEqual(result.index.entries.map((e) => e.name), ['alpha']);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('reindexPaths is a no-op for an unchanged mtime/size', () => {
  const root = fixture({ 'rules/alpha.md': '---\nname: alpha\n---\n# Alpha\n' });
  try {
    const before = buildIndex(root);
    const result = reindexPaths(root, before, ['rules/alpha.md']);
    assert.equal(result.mode, 'noop');
    assert.equal(result.index, before);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('reindexPaths falls back to a full rebuild for structural paths', () => {
  const root = fixture({ 'rules/alpha.md': '---\nname: alpha\n---\n# Alpha\n' });
  try {
    const before = buildIndex(root);
    mkdirSync(join(root, '30-new-tree'));
    writeFileSync(join(root, '30-new-tree/SKILL.md'), '---\nname: new-tree\ndescription: fresh\n---\n# New\n');
    const result = reindexPaths(root, before, ['30-new-tree']);
    assert.equal(result.mode, 'full');
    assert.ok(result.index.entries.some((e) => e.path === '30-new-tree/SKILL.md'));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('digestFor is stable for a given entry list and tracks size', () => {
  const root = fixture({
    'rules/a.md': '---\nname: a\n---\n# A\n',
    'rules/b.md': '---\nname: b\n---\n# B\n',
  });
  try {
    const index = buildIndex(root);
    // Entries are always sorted before digesting, so the digest is reproducible.
    assert.equal(digestFor([...index.entries]), digestFor([...index.entries]));
    const bigger = index.entries.map((e) => (e.name === 'a' ? { ...e, sizeBytes: e.sizeBytes + 1 } : e));
    assert.notEqual(digestFor(bigger), digestFor(index.entries));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// ── Live watcher ────────────────────────────────────────────────────────────

test('watcher re-indexes an added skill file and publishes it', async () => {
  const root = fixture({ 'rules/alpha.md': '---\nname: alpha\ndescription: first\n---\n# Alpha\n' });
  mkdirSync(join(root, 'rules'), { recursive: true });
  let index: IndexFile = buildIndex(root);
  const events: Array<{ digest: string; changed: string[] }> = [];
  const watcher = startIndexWatcher({
    root,
    index: () => index,
    onIndex: (next, info) => {
      index = next;
      events.push({ digest: next.digest, changed: info.changed });
    },
    debounceMs: 20,
    persistent: false,
  });
  try {
    await waitForRulesWatch(root, () => index);
    events.length = 0;
    mkdirSync(join(root, '06-build-and-slice-loop'), { recursive: true });
    writeFileSync(
      join(root, '06-build-and-slice-loop/SKILL.md'),
      '---\nname: build-and-slice-loop\ndescription: slice a feature into vertical increments\n---\n# Build\n',
    );

    await waitFor(() => events.length > 0 || watcher.pending().length > 0);
    watcher.flush();

    assert.ok(events.length >= 1, 'watcher never published an index');
    assert.ok(
      index.entries.some((e) => e.name === 'build-and-slice-loop' && e.kind === 'skill'),
      `missing new skill; have ${index.entries.map((e) => e.name).join(', ')}`,
    );
  } finally {
    watcher.close();
    rmSync(root, { recursive: true, force: true });
  }
});

// Observe a publication from the same watched directory before testing changes.
async function waitForRulesWatch(root: string, currentIndex: () => IndexFile): Promise<void> {
  const path = 'rules/watcher-ready.md';
  const file = join(root, path);
  const indexed = () => currentIndex().entries.some((entry) => entry.path === path);
  try {
    for (let attempt = 0; attempt < 20 && !indexed(); attempt++) {
      writeFileSync(file, '---\nname: watcher-ready\n---\n# Ready\n');
      await new Promise((resolve) => setTimeout(resolve, 125));
    }
    assert.ok(indexed(), 'watcher did not publish the readiness file');
  } finally {
    unlinkSync(file);
  }
  await waitFor(() => !indexed());
}

test('watcher re-reads a modified file and drops a deleted one', async () => {
  const root = fixture({
    'rules/alpha.md': '---\nname: alpha\ndescription: original\n---\n# Alpha\n',
    'rules/beta.md': '---\nname: beta\ndescription: doomed\n---\n# Beta\n',
  });
  let index: IndexFile = buildIndex(root);
  const watcher = startIndexWatcher({
    root,
    index: () => index,
    onIndex: (next) => {
      index = next;
    },
    debounceMs: 20,
  });
  try {
    await waitForRulesWatch(root, () => index);
    writeFileSync(join(root, 'rules/alpha.md'), '---\nname: alpha\ndescription: corrected words\n---\n# Alpha\n');
    await waitFor(() => index.entries.find((entry) => entry.name === 'alpha')?.description === 'corrected words');
    watcher.flush();
    assert.match(index.entries.find((e) => e.name === 'alpha')!.description, /corrected words/);

    unlinkSync(join(root, 'rules/beta.md'));
    await waitFor(() => !index.entries.some((entry) => entry.name === 'beta'));
    watcher.flush();
    assert.equal(index.entries.some((e) => e.name === 'beta'), false);
  } finally {
    watcher.close();
    rmSync(root, { recursive: true, force: true });
  }
});

test('a closed watcher stops publishing and close is idempotent', async () => {
  const root = fixture({ 'rules/alpha.md': '---\nname: alpha\n---\n# Alpha\n' });
  let index: IndexFile = buildIndex(root);
  let published = 0;
  const watcher = startIndexWatcher({
    root,
    index: () => index,
    onIndex: (next) => {
      index = next;
      published++;
    },
    debounceMs: 20,
  });
  try {
    watcher.close();
    watcher.close();
    writeFileSync(join(root, 'rules/new.md'), '---\nname: new\n---\n# New\n');
    await new Promise((resolve) => setTimeout(resolve, 150));
    watcher.flush();
    assert.equal(published, 0);
    assert.equal(watcher.pending().length, 0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a renamed rule drops its old name and answers under the new one', async () => {
  const root = fixture({ 'rules/alpha.md': '---\nname: alpha\ndescription: vestigiallexeme\n---\n# Alpha\n' });
  let index: IndexFile = buildIndex(root);
  const view = new GatewayView(() => index);
  const watcher = startIndexWatcher({
    root,
    index: () => index,
    onIndex: (next) => {
      index = next;
    },
    debounceMs: 20,
  });
  try {
    await waitForRulesWatch(root, () => index);
    assert.ok(view.names.get('alpha'), 'precondition: alpha is indexed');

    // A rename is `mv` plus an edit: the platform may report the new path without a
    // delete for the old one, so the drop has to come from the index sweep.
    renameSync(join(root, 'rules/alpha.md'), join(root, 'rules/omega.md'));
    writeFileSync(join(root, 'rules/omega.md'), '---\nname: omega\ndescription: renamed wording\n---\n# Omega\n');

    await waitFor(() => view.names.has('omega') && !view.names.has('alpha'));
    watcher.flush();

    assert.equal(index.entries.some((e) => e.path === 'rules/alpha.md'), false, 'old path must leave the index');
    assert.equal(index.entries.some((e) => e.name === 'alpha'), false, 'old name and aliases must disappear');
    assert.ok(view.names.get('omega')?.length, 'new name must resolve');
    assert.equal(searchEntries(index.entries, 'omega').length, 1);
    assert.equal(searchEntries(index.entries, 'vestigiallexeme').length, 0, 'old body must not answer search');
  } finally {
    watcher.close();
    rmSync(root, { recursive: true, force: true });
  }
});

test('a renamed skill directory rebuilds and retires the old tree', async () => {
  const root = fixture({ '06-old-name/SKILL.md': '---\nname: old-name\ndescription: skill before rename\n---\n# Old\n' });
  mkdirSync(join(root, 'rules'), { recursive: true });
  let index: IndexFile = buildIndex(root);
  const view = new GatewayView(() => index);
  const modes: string[] = [];
  const watcher = startIndexWatcher({
    root,
    index: () => index,
    onIndex: (next, info) => {
      index = next;
      modes.push(info.mode);
    },
    debounceMs: 20,
  });
  try {
    await waitForRulesWatch(root, () => index);
    modes.length = 0;
    assert.ok(view.names.get('old-name'), 'precondition: old-name is indexed');

    renameSync(join(root, '06-old-name'), join(root, '07-new-name'));
    writeFileSync(join(root, '07-new-name/SKILL.md'), '---\nname: new-name\ndescription: skill after rename\n---\n# New\n');

    await waitFor(() => view.names.has('new-name') && !view.names.has('old-name'));
    watcher.flush();

    assert.equal(index.entries.some((e) => e.path.startsWith('06-old-name/')), false);
    assert.ok(index.entries.some((e) => e.path === '07-new-name/SKILL.md' && e.name === 'new-name'));
    assert.deepEqual(modes, ['full'], 'a directory rename is structural and must rebuild');
  } finally {
    watcher.close();
    rmSync(root, { recursive: true, force: true });
  }
});

test('an editor save plus a write burst collapses into one rebuild', async () => {
  const root = fixture({ 'rules/alpha.md': '---\nname: alpha\ndescription: original\n---\n# Alpha\n' });
  let index: IndexFile = buildIndex(root);
  let published = 0;
  const watcher = startIndexWatcher({
    root,
    index: () => index,
    onIndex: (next) => {
      index = next;
      published++;
    },
    debounceMs: 100,
  });
  try {
    await waitForRulesWatch(root, () => index);
    published = 0;
    const target = join(root, 'rules/alpha.md');
    const temp = join(root, 'rules/alpha.md.tmp');
    // Atomic save: write a sibling temp file, then rename it over the target.
    writeFileSync(temp, '---\nname: alpha\ndescription: saved atomically\n---\n# Alpha\n');
    renameSync(temp, target);
    // Then a rapid burst of ordinary writes, all inside one debounce window.
    for (const n of [1, 2, 3]) {
      writeFileSync(target, `---\nname: alpha\ndescription: burst ${n}\n---\n# Alpha\n`);
    }

    await waitFor(() => index.entries.find((e) => e.name === 'alpha')?.description === 'burst 3');
    watcher.flush();
    // Give a stray late event its own window; a collapse must not publish again.
    await new Promise((resolve) => setTimeout(resolve, 250));
    watcher.flush();

    assert.equal(index.entries.find((e) => e.name === 'alpha')!.description, 'burst 3');
    assert.equal(published, 1, `expected one settled rebuild, saw ${published}`);
  } finally {
    watcher.close();
    rmSync(root, { recursive: true, force: true });
  }
});

// ── Live view ───────────────────────────────────────────────────────────────

test('GatewayView picks up a swap without rebuilding the server', () => {
  const root = fixture({ 'rules/alpha.md': '---\nname: alpha\n---\n# Alpha\n' });
  try {
    let index = buildIndex(root);
    const view = new GatewayView(() => index);
    assert.equal(view.names.get('alpha')?.length, 1);

    writeFileSync(join(root, 'rules/beta.md'), '---\nname: beta\n---\n# Beta\n');
    index = reindexPaths(root, index, ['rules/beta.md']).index;

    assert.equal(view.index.entries.length, 2);
    assert.ok(view.names.get('beta'), 'new entry must be addressable by name');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('removing a package marker drops nested references but preserves a same-name rule', () => {
  const marker = 'skills/tool/SKILL.md';
  const root = fixture({
    [marker]: '---\nname: tool\ndescription: An example\n---\n# Tool',
    'skills/tool/references/example.md': '# Reference',
    'rules/tool.md': '# Tool rule',
  });
  try {
    const before = buildIndex(root);
    assert.equal(before.entries.length, 3);
    assert.equal(new GatewayView(before).names.get(marker)?.[0]?.path, marker);
    unlinkSync(join(root, marker));
    const after = reindexPaths(root, before, [marker]).index;
    assert.deepEqual(after.entries.map((e) => e.path), ['rules/tool.md']);
    assert.equal(after.digest, buildIndex(root).digest);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// Simulate platform-specific notifications while keeping the index and files real.
function simulateWatch(t: TestContext, recursiveAvailable: boolean) {
  const handles = new Map<string, EventEmitter>();
  t.mock.method(fs, 'watch', (dir: string, options: { recursive: boolean }, listener: () => void) => {
    if (!recursiveAvailable && options.recursive) throw new Error('recursive watch unavailable');
    const handle = Object.assign(new EventEmitter(), {
      close: () => {
        if (handles.get(dir) === handle) handles.delete(dir);
      },
    });
    handles.set(dir, handle);
    return handle.on('change', listener);
  });
  return handles;
}

test('unnamed changes coalesce into a full scan and close cancels the next one', (t) => {
  const handles = simulateWatch(t, true);
  const root = fixture({ 'rules/a.md': '# Before' });
  let index = buildIndex(root);
  const modes: string[] = [];
  const watcher = startIndexWatcher({
    root, index: () => index,
    onIndex: (next, event) => { index = next; modes.push(event.mode); },
  });
  try {
    const handle = handles.get(root)!;
    writeFileSync(join(root, 'rules/b.md'), '# After');
    handle.emit('change', 'rename', null);
    handle.emit('change', 'change', undefined);
    assert.equal(watcher.flush(), true);
    assert.equal(index.digest, buildIndex(root).digest);
    assert.deepEqual(modes, ['full']);
    handle.emit('change', 'change', null);
    watcher.close();
    handle.emit('change', 'rename', 'rules/b.md');
    assert.equal(watcher.flush(), false);
    assert.deepEqual(watcher.pending(), []);
    assert.equal(handles.size, 0);
  } finally {
    watcher.close();
    rmSync(root, { recursive: true, force: true });
  }
});

test('fallback follows package creation, nested edits and removal', (t) => {
  const handles = simulateWatch(t, false);
  const root = fixture({ 'rules/a.md': '# A' });
  const pkg = join(root, 'skills', 'demo.v2');
  const refs = join(pkg, 'references');
  const errors: unknown[] = [];
  let index = buildIndex(root);
  const watcher = startIndexWatcher({
    root, index: () => index, onIndex: (next) => { index = next; },
    onError: (error) => errors.push(error),
  });
  try {
    assert.equal(errors.length, 1);
    mkdirSync(refs, { recursive: true });
    mkdirSync(join(pkg, 'node_modules'));
    writeFileSync(join(pkg, 'SKILL.md'), '# Package');
    handles.get(root)!.emit('change', 'rename', 'skills');
    assert.equal(watcher.flush(), true);
    assert.ok(handles.has(refs));
    assert.equal(handles.has(join(pkg, 'node_modules')), false);
    writeFileSync(join(refs, 'a.md'), '# Nested');
    handles.get(refs)!.emit('change', 'rename', 'a.md');
    assert.equal(watcher.flush(), true);
    assert.equal(index.entries.length, 3);
    rmSync(pkg, { recursive: true });
    handles.get(join(root, 'skills'))!.emit('change', 'rename', 'demo.v2');
    assert.equal(watcher.flush(), true);
    assert.equal(index.entries.length, 1);
    assert.equal(handles.has(refs), false);
    assert.equal(errors.length, 1);
  } finally {
    watcher.close();
    rmSync(root, { recursive: true, force: true });
    assert.equal(handles.size, 0);
  }
});

test('a vanished root reports startup failure and remains closeable', () => {
  const root = fixture({});
  const index = buildIndex(root);
  rmSync(root, { recursive: true });
  const errors: unknown[] = [];
  const watcher = startIndexWatcher({
    root, index: () => index, onIndex: () => assert.fail('unexpected index'),
    onError: (error) => errors.push(error),
  });
  watcher.close();
  watcher.close();
  assert.ok(errors.length > 0);
});

test('an asynchronous recursive error retires the handle and restores local watches', (t) => {
  const handles = simulateWatch(t, true);
  const root = fixture({ 'rules/a.md': '# Before' });
  let index = buildIndex(root);
  const errors: unknown[] = [];
  const watcher = startIndexWatcher({
    root, index: () => index, onIndex: (next) => { index = next; },
    onError: (error) => errors.push(error),
  });
  try {
    const old = handles.get(root)!;
    const failure = new Error('watch interrupted');
    old.emit('error', failure);
    assert.deepEqual(errors, [failure]);
    assert.equal(watcher.flush(), true);
    assert.notEqual(handles.get(root), old);
    old.emit('change', 'rename', 'rules/ghost.md');
    assert.deepEqual(watcher.pending(), []);
    writeFileSync(join(root, 'rules/b.md'), '# New rule');
    handles.get(join(root, 'rules'))!.emit('change', 'rename', 'b.md');
    assert.equal(watcher.flush(), true);
    assert.equal(index.entries.length, 2);
  } finally {
    watcher.close();
    rmSync(root, { recursive: true, force: true });
  }
});

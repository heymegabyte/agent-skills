import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = join(root, 'run-the-loop');
const manifest = JSON.parse(readFileSync(join(source, 'manifest.json'), 'utf8'));
const file = 'CONSTITUTION.md';
const master = readFileSync(join(source, manifest.sharedDir, file));

function fixture(t) {
  const repo = mkdtempSync(join(tmpdir(), 'loop project '));
  t.after(() => rmSync(repo, { recursive: true, force: true }));
  const loop = join(repo, '.claude', 'run-the-loop');
  function sync(flag, apply = false) {
    const result = execFileSync(
      process.execPath,
      [join(root, 'bin/sync-run-the-loop.mjs'), flag, repo, ...(apply ? ['--apply'] : [])],
      { cwd: repo, encoding: 'utf8', timeout: 10000, stdio: ['ignore', 'pipe', 'pipe'] },
    );
    const report = JSON.parse(result);
    assert.equal(report.mode, apply ? 'apply' : 'dry-run');
    assert.deepEqual(report.results.map((row) => row.repo), [repo]);
    return report.results[0];
  }
  return { repo, loop, sync };
}

test('preview and initialization install complete shared guidance in a blank project', (t) => {
  const { repo, loop, sync } = fixture(t);
  assert.equal(sync('--init').shared.find((row) => row.f === file).state, 'ADD');
  assert.deepEqual(readdirSync(repo), []);
  const initial = sync('--init', true);
  assert.equal(initial.created, true);
  for (const [folder, files] of [[manifest.sharedDir, manifest.shared], [manifest.templatesDir, manifest.templates]]) {
    for (const name of files) {
      const document = readFileSync(join(loop, name));
      const original = readFileSync(join(source, folder, name));
      const expected = name === 'README.md'
        ? Buffer.from(original.toString('utf8').replace('(../_shared/CONSTITUTION.md)', '(./CONSTITUTION.md)'))
        : original;
      assert.deepEqual(document, expected, name);
      const text = document.toString('utf8');
      assert.doesNotMatch(text, /@gmail\.com|@megabyte\.space|~\/\.claude\/projects|pkill -f|git add -f|ng build|CLOUDFLARE_API_KEY/i, name);
      for (const [, destination] of text.matchAll(/\]\((\.{1,2}\/[^)#]+)\)/g)) {
        assert.ok(readFileSync(join(loop, destination)).length, name + ' → ' + destination);
      }
    }
  }
  const instructions = readFileSync(join(loop, file), 'utf8');
  assert.doesNotMatch(instructions, /[\w.-]+@[\w.-]+\.\w+|capture supported cookies|recordings become training data/i);
  assert.match(instructions, /isolated synthetic tenant/i);
  assert.match(instructions, /retention period/i);
  assert.match(instructions, /negative control/i);
  assert.match(instructions, /SIMULATED/);
  assert.match(instructions, /CREATE → RENDER → EXPERIENCE → CRITIQUE → MODIFY → COMPARE/);
  assert.match(instructions, /# THE 15-MINUTE HEARTBEAT/);
});

test('preview is inert and sync refreshes the constitution without replacing project state', (t) => {
  const { loop, sync } = fixture(t);
  sync('--init', true);
  const own = [...manifest.projectOwned, ...manifest.templates, '.fire-lease.json', 'progress.md'];
  const target = join(loop, file);
  writeFileSync(target, 'old shared text');
  for (const name of own) writeFileSync(join(loop, name), 'project-owned ' + name);
  function checkState() {
    for (const name of own) assert.equal(readFileSync(join(loop, name), 'utf8'), 'project-owned ' + name);
  }
  assert.equal(sync('--repo').shared.find((row) => row.f === file).state, 'UPDATE');
  assert.equal(readFileSync(target, 'utf8'), 'old shared text');
  checkState();
  for (const state of ['UPDATE', 'SAME']) {
    const result = sync('--repo', true);
    assert.equal(result.shared.find((row) => row.f === file).state, state);
    assert.deepEqual(readFileSync(target), master);
    checkState();
  }
});

test('the README identifies the constitution in source and installed layouts', (t) => {
  const { repo, loop, sync } = fixture(t);
  const name = 'README.md';
  const seed = readFileSync(join(source, manifest.templatesDir, name), 'utf8');
  for (const [, link] of seed.matchAll(/\]\((\.{1,2}\/[^)#]+)\)/g)) {
    assert.ok(readFileSync(join(source, manifest.templatesDir, link)).length, link);
  }
  const canonical = `run-the-loop/${manifest.sharedDir}/${file}`;
  const installed = `${manifest.targetDir}/${file}`;
  assert.ok(seed.includes(canonical), canonical);
  assert.ok(seed.includes(`(../${manifest.sharedDir}/${file})`));
  sync('--init', true);
  const result = readFileSync(join(loop, name), 'utf8');
  assert.ok(result.includes(installed), installed);
  assert.ok(result.includes(`(./${file})`));
  assert.deepEqual(readFileSync(join(repo, installed)), readFileSync(join(root, canonical)));
});

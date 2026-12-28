import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { verifyArchive } from '../bin/lib/package-inventory.mjs';
import { compareSimulation, selectedFiles } from '../bin/check-jsr-dry-run.mjs';
const read = (name) => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const names = ['.env', '.env.local', '.env.production.local', '.dev.vars', '.dev.vars.preview'];
function fixture(t) {
  const cwd = realpathSync(mkdtempSync(join(tmpdir(), 'settings-fixture-')));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const settings = ['', 'bin/', 'rules/sub/'].flatMap((prefix) =>
    names.map((name) => prefix + name),
  );
  const kept = ['bin/keep.ts', 'rules/sub/keep.md'];
  const put = (name, data) => writeFileSync(join(cwd, name), data);
  mkdirSync(join(cwd, 'bin'));
  mkdirSync(join(cwd, 'rules/sub'), { recursive: true });
  for (const file of settings) put(file, 'SYNTHETIC=fixture');
  for (const file of kept) put(file, 'export {};');
  const env = {
    PATH: process.env.PATH,
    HOME: cwd,
    GIT_CONFIG_NOSYSTEM: '1',
    NO_COLOR: '1',
    DENO_NO_UPDATE_CHECK: '1',
  };
  const run = (program, args) =>
    execFileSync(program, args, { cwd, env, encoding: 'utf8', timeout: 30000, stdio: 'pipe' });
  return { cwd, settings, kept, put, env, run };
}
test('Git ignores local settings at all levels and retains the contributor reference', (t) => {
  const { put, run, settings, kept } = fixture(t);
  put('.gitignore', read('.gitignore'));
  run('git', ['init', '-q']);
  const ignored = run('git', [
    'check-ignore',
    '--no-index',
    '--',
    ...settings,
    ...kept,
    '.env.example',
  ])
    .trim()
    .split('\n');
  assert.deepEqual(ignored, settings);
});
test('npm packs the modules without nested local configuration even outside Git', (t) => {
  const { put, run, settings, kept } = fixture(t);
  put(
    'package.json',
    JSON.stringify({
      name: 'settings-fixture',
      version: '1.0.0',
      files: JSON.parse(read('package.json')).files,
    }),
  );
  const [pack] = JSON.parse(
    run('npm', ['pack', '--ignore-scripts', '--offline', '--dry-run', '--json']),
  );
  const paths = pack.files.map((f) => f.path);
  for (const name of kept) assert.ok(paths.includes(name), name);
  assert.deepEqual(
    paths.filter((name) => settings.includes(name)),
    [],
  );
});
test('JSR and the expected inventory omit local files without masking alias drift', (t) => {
  const { cwd, put, settings, kept, env } = fixture(t);
  const publish = JSON.parse(read('jsr.json')).publish;
  publish.exclude = publish.exclude.filter((pattern) => !pattern.startsWith('agents/'));
  const manifest = {
    name: '@audit/fixture',
    version: '1.0.0',
    exports: './bin/keep.ts',
    license: 'MIT',
    publish,
  };
  put('jsr.json', JSON.stringify(manifest));
  assert.deepEqual(selectedFiles(cwd, manifest, [...settings, ...kept]), new Set(kept));
  const result = spawnSync(
    'deno',
    ['publish', '--dry-run', '--config', 'jsr.json', '--allow-dirty'],
    { cwd, env, encoding: 'utf8', timeout: 30000 },
  );
  if (result.error?.code === 'ENOENT' && process.env.REQUIRE_DENO !== '1')
    return t.diagnostic('Deno unavailable. Checked manifest selection only.');
  assert.ifError(result.error);
  const log = result.stderr + result.stdout;
  assert.equal(result.status, 0, log);
  const expected = selectedFiles(cwd, manifest, [...settings, ...kept, 'jsr.json']);
  assert.equal(compareSimulation(cwd, manifest, expected, log), expected.size);
});
test('archive verification rejects unexpected private members', (t) => {
  const { cwd, settings } = fixture(t);
  for (const path of settings)
    assert.throws(() => verifyArchive(cwd, cwd, [], [{ path }]), /Local configuration/);
});

test('npm keeps consumer sources and omits nested dependency installations', (t) => {
  const { cwd, put, run } = fixture(t);
  const consumer = 'fixtures/theme-tools-release/nexus-consumer';
  const nested = consumer + '/node_modules/@example/local';
  mkdirSync(join(cwd, nested), { recursive: true });
  put(consumer + '/verify.mjs', 'export {};');
  put(nested + '/index.js', 'module.exports = {};');
  put(
    'package.json',
    JSON.stringify({
      name: 'installed-consumer-fixture',
      version: '1.0.0',
      files: JSON.parse(read('package.json')).files,
    }),
  );
  const [pack] = JSON.parse(
    run('npm', ['pack', '--ignore-scripts', '--offline', '--dry-run', '--json']),
  );
  const paths = pack.files.map((file) => file.path);
  assert.ok(paths.includes(consumer + '/verify.mjs'));
  assert.deepEqual(paths.filter((path) => path.split('/').includes('node_modules')), []);
});

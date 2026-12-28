import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

const root = join(import.meta.dirname, '..');
const homes = ['.claude/CLAUDE.md', '.codex/AGENTS.md', '.gemini/GEMINI.md', '.config/opencode/AGENTS.md'];
const mirrors = ['CLAUDE.md', 'AGENTS.md', 'GEMINI.md', 'CODEX.md'];
const config = 'config/instruction-targets.json';
const source = 'policies/operational-prompt-hydration.md';
const read = file => readFileSync(file, 'utf8');
const block = read(join(root, mirrors[0])).match(/<!-- EMDASH:POLICY:BEGIN[^]*?<!-- EMDASH:POLICY:END -->/)[0];
const current = 'before\n' + block + '\nafter\n';
const stale = current.replace(' -->\n', ' -->\nOld material ');

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'policy projections '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const repo = join(dir, 'node_modules', 'fixture');
  for (const file of [config, source, ...mirrors, 'schemas/instruction-targets.schema.json', 'bin/check-global-homes-policy.mjs',
    'bin/validate-schema-instance.ts', 'bin/manage-policy-blocks.ts', 'bin/cli-entrypoint.ts',
    'bin/lib/plugin-typescript.mjs', 'bin/lib/schema-instance.mjs']) {
    mkdirSync(dirname(join(repo, file)), { recursive: true });
    copyFileSync(join(root, file), join(repo, file));
  }
  const home = join(dir, 'home');
  mkdirSync(home);
  const paths = homes.map(path => join(home, path));
  function install(content) {
    for (const path of paths) {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, content);
    }
  }
  function run(...args) {
    const result = spawnSync(process.execPath, [join(repo, 'bin/check-global-homes-policy.mjs'), '--installed-root', home, '--json', ...args],
      { encoding: 'utf8', cwd: dir, env: { HOME: home, PATH: process.env.PATH }, timeout: 15000 });
    assert.ifError(result.error);
    return result;
  }
  return { paths, repo, run, install };
}

test('verify all source and mirror bindings before repair', t => {
  const f = fixture(t);
  f.install(stale);
  for (const file of [source, ...mirrors, config]) {
    const path = join(f.repo, file);
    const original = read(path);
    const mutations = [original.replace(file === source ? 'policy_version:' : ' -->\n' + block.split('\n')[1], 'Changed material')];
    if (file === config) {
      mutations.length = 0;
      for (const key of ['coreDigest', 'sourceDigest', 'policyVersion', 'target']) {
        const data = JSON.parse(original);
        if (key === 'target') data.targets.at(-1).canonicalSourceDigest = 'sha256:' + 'a'.repeat(64);
        else data.canonicalPolicy[key] = key === 'policyVersion' ? '9.9.9' : 'sha256:' + 'b'.repeat(64);
        mutations.push(JSON.stringify(data));
      }
    } else if (mirrors.includes(file)) mutations.push(original + '\n' + block);
    for (const text of mutations) {
      assert.notEqual(text, original);
      writeFileSync(path, text);
      const result = f.run('--fix');
      assert.equal(result.status, 2, file + result.stderr);
      assert.ok(f.paths.every(path => read(path) === stale));
    }
    writeFileSync(path, original);
  }
});

test('strict audit distinguishes absence, drift and verified repair', t => {
  const f = fixture(t);
  assert.equal(f.run('--ci').status, 0);
  assert.equal(f.run('--require-all').status, 1);
  f.install(stale);
  chmodSync(f.paths[0], 0o600);
  const drift = f.run('--ci');
  assert.equal(drift.status, 1, drift.stderr);
  assert.equal(JSON.parse(drift.stdout).summary.drift, 4);
  const fixed = f.run('--fix', '--require-all');
  assert.equal(fixed.status, 0, fixed.stderr);
  assert.equal(JSON.parse(fixed.stdout).summary.fixed, 4);
  assert.equal(statSync(f.paths[0]).mode & 0o777, 0o600);
  assert.ok(f.paths.every(path => read(path) === current));
  assert.equal(JSON.parse(f.run('--fix').stdout).summary.ok, 4);
});

test('ambiguous markers and redirected repairs stay untouched', t => {
  const f = fixture(t);
  for (const text of [current + block, stale.replace('END -->', 'END broken -->'), stale.replace('id="operational-prompt-hydration"', 'id="foreign"'), 'plain']) {
    f.install(text);
    assert.equal(f.run('--fix').status, 1);
    assert.ok(f.paths.every(path => read(path) === text));
  }
  f.install(stale);
  const external = join(f.repo, 'other.md');
  writeFileSync(external, stale);
  rmSync(f.paths[0]);
  symlinkSync(external, f.paths[0]);
  assert.equal(f.run('--fix').status, 1);
  assert.equal(read(external), stale);
});

test('invalid options never turn into a write', t => {
  const f = fixture(t);
  f.install(stale);
  assert.equal(f.run('--fix', '--preview').status, 2);
  assert.ok(f.paths.every(path => read(path) === stale));
});

test('a different digest requires the exact previous source for a migration', t => {
  const f = fixture(t);
  const version = JSON.parse(read(join(f.repo, config))).canonicalPolicy.policyVersion;
  const oldSource = read(join(f.repo, source)).replace('policy_version: ' + version, 'policy_version: 0.0.1');
  const oldPath = join(f.repo, 'previous.md');
  writeFileSync(oldPath, oldSource);
  const hash = text => createHash('sha256').update(text).digest('hex');
  const prior = current.replace('version="' + version + '"', 'version="0.0.1"')
    .replace(/digest="sha256:[0-9a-f]+"/, 'digest="sha256:' + hash(oldSource) + '"')
    .replace(/source-revision="[0-9a-f]+"/, 'source-revision="' + hash(oldSource).slice(0, 40) + '"');
  f.install(prior);
  assert.equal(f.run('--fix').status, 1);
  assert.equal(f.run('--fix', '--previous-canonical', join(f.repo, source)).status, 1);
  assert.ok(f.paths.every(path => read(path) === prior));
  assert.equal(f.run('--fix', '--previous-canonical', oldPath).status, 0);
  assert.ok(f.paths.every(path => read(path) === current));
});

test('repair preserves invalid bytes and rejects undecodable input', t => {
  const f = fixture(t);
  const bytes = Buffer.concat([Buffer.from([0xff]), Buffer.from(stale)]);
  f.install(bytes);
  const result = f.run('--fix');
  assert.notEqual(result.status, 0);
  for (const file of f.paths) assert.deepEqual(readFileSync(file), bytes);
});

test('repair preserves BOM, Unicode and CRLF around a standalone managed block', t => {
  const f = fixture(t);
  f.install('\uFEFF' + stale.slice('before\n'.length).replace('\nafter\n', '\r\n尾\r\n'));
  assert.equal(f.run('--fix').status, 0);
  for (const file of f.paths) assert.deepEqual(readFileSync(file), Buffer.from('\uFEFF' + block + '\r\n尾\r\n'));
  assert.equal(JSON.parse(f.run('--require-all').stdout).summary.ok, 4);
});

test('linked policy inputs distinguish readable files from broken and nonregular targets', t => {
  const f = fixture(t);
  f.install(current);
  for (const file of f.paths) rmSync(file);
  const valid = join(f.repo, 'linked.md');
  writeFileSync(valid, current);
  symlinkSync(join(f.repo, 'absent.md'), f.paths[0]);
  symlinkSync(f.paths[1], f.paths[1]);
  symlinkSync(f.repo, f.paths[2]);
  symlinkSync(valid, f.paths[3]);
  const result = f.run('--fix', '--require-all');
  assert.equal(result.status, 1, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout).homes.map(item => item.status), ['drift', 'drift', 'drift', 'ok']);
  assert.equal(read(valid), current);
  assert.equal(statSync(f.paths[3]).ino, statSync(valid).ino);
});

test('a linked named pipe cannot stall the other homes', { skip: process.platform === 'win32' }, t => {
  const f = fixture(t);
  f.install(current);
  const pipe = join(f.repo, 'pending');
  assert.equal(spawnSync('mkfifo', [pipe]).status, 0);
  rmSync(f.paths[0]);
  symlinkSync(pipe, f.paths[0]);
  const result = f.run('--ci');
  assert.equal(result.status, 1, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout).summary, { present: 4, ok: 3, drift: 1, fixed: 0, absent: 0 });
  assert.equal(f.run('--fix', '--previous-canonical', pipe).status, 2);
  assert.ok(statSync(pipe).isFIFO());
});

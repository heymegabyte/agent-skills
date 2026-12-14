import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  statSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const repo = join(import.meta.dirname, '..');
const metadata = (file) => JSON.parse(readFileSync(join(repo, file), 'utf8'));

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'map fixture #'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = (name) => join(root, name);
  const skills = metadata('.claude-plugin/plugin.json').skills;
  const servers = metadata('mcp-servers/_registry.json').servers;
  const inputs = [
    ...skills,
    ...servers.map(({ name, mainEntry }) => 'mcp-servers/' + name + '/' + mainEntry),
    'agents',
    'bin',
    '_packs',
    'rules',
    'commands',
    'hooks',
    'mcp-servers/_registry.json',
    '.claude-plugin/plugin.json',
    '.validate-packs-ignore',
  ];
  for (const name of inputs) {
    cpSync(join(repo, name), file(name), { recursive: true, verbatimSymlinks: true });
  }
  const output = file('docs/ARCHITECTURE.md');
  const run = (status, ...args) => {
    const result = spawnSync(process.execPath, [file('bin/gen-architecture-map.mjs'), ...args], {
      cwd: tmpdir(),
      encoding: 'utf8',
      timeout: 20000,
    });
    assert.ifError(result.error);
    assert.equal(result.status, status, result.stderr || result.stdout);
  };
  return { output, run, file };
}

test('check is read-only and detects drift independently of the working directory', (t) => {
  const { output, run } = fixture(t);
  run(1, '--check');
  assert.throws(() => readFileSync(output), { code: 'ENOENT' });
  run(0);
  const current = readFileSync(output);
  assert.deepEqual(current, readFileSync(join(repo, 'docs/ARCHITECTURE.md')));
  for (const [, path] of current.toString().matchAll(/\]\(\.\.\/([^)]*)\)/g)) {
    assert.ok(statSync(join(repo, path)).isFile(), path);
  }
  run(0, '--check');
  writeFileSync(output, 'old');
  run(1, '--check');
  run(2, '--typo');
  assert.equal(readFileSync(output, 'utf8'), 'old');
  run(0);
  assert.deepEqual(readFileSync(output), current);
});

test('report plugin declarations, complete descriptions and profile aliases', (t) => {
  const { output, run, file } = fixture(t);
  writeFileSync(
    file('commands/sample.md'),
    '---\r\ndescription: >-\r\n  v2.2 | build\r\n  docs\r\n---\r\ndescription: body-only\r\n',
  );
  run(0);
  const result = readFileSync(output, 'utf8');
  assert.match(result, /WCAG 2\.2 AA/);
  assert.match(result, /v2\.2 .* build docs/);
  assert.doesNotMatch(result, /body-only|\.claude\/hooks|\/Users\/|Generated: /);
  for (const name of Object.keys(metadata('hooks/hooks.json').hooks))
    assert.ok(result.includes(name));
  assert.match(result, /meta-orchestrator.*ceo/);
  for (const dir of metadata('.claude-plugin/plugin.json').skills)
    assert.ok(result.includes(dir.slice(2)));
  for (const server of metadata('mcp-servers/_registry.json').servers)
    assert.ok(result.includes(server.name));
});

test('invalid inputs and linked output leave existing data alone', (t) => {
  const { output, run, file } = fixture(t);
  mkdirSync(file('docs'));
  writeFileSync(output, 'preserve');
  for (const [path, bad] of [
    ['commands/deploy.md', 'description: outside a header'],
    ['_packs/ai.yml', 'members: []'],
    ['mcp-servers/_registry.json', '{"count":0,"servers":[]}'],
    ['hooks/hooks.json', '{"hooks":{"Test":[{}]}}'],
  ]) {
    const existing = readFileSync(file(path));
    writeFileSync(file(path), bad);
    run(1);
    assert.equal(readFileSync(output, 'utf8'), 'preserve');
    writeFileSync(file(path), existing);
  }
  rmSync(file('bin/prompt-hydration-hook.mjs'));
  run(1);
  assert.equal(readFileSync(output, 'utf8'), 'preserve');
  cpSync(join(repo, 'bin/prompt-hydration-hook.mjs'), file('bin/prompt-hydration-hook.mjs'));
  rmSync(output);
  writeFileSync(file('other'), 'preserve');
  symlinkSync('../other', output);
  run(1);
  assert.equal(readFileSync(file('other'), 'utf8'), 'preserve');
});

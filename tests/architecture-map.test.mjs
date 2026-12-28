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

function fixture(t, inventory) {
  const root = mkdtempSync(join(tmpdir(), 'map fixture #'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = (name) => join(root, name);
  const skills = metadata('.claude-plugin/plugin.json').skills;
  const servers = inventory ?? metadata('mcp-servers/_registry.json').servers;
  const inputs = [
    ...skills,
    ...servers.map(({ name, mainEntry }) => 'mcp-servers/' + name + '/' + mainEntry),
    'agents',
    'bin',
    '_packs',
    'rules',
    'commands',
    'hooks',
    'output-styles',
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

test('distinguishes declared styles, handler configuration and canonical MCP implementations', (t) => {
  const { output, run } = fixture(t);
  run(0);
  const map = readFileSync(output, 'utf8');
  assert.ok(map.includes('Python 3.9+'));
  assert.ok(map.includes('[plugin manifest](../.claude-plugin/plugin.json)'));
  assert.ok(map.includes('[hook configuration](../hooks/hooks.json)'));
  assert.match(map, /emdash-concise.md\) \| yes/);
  assert.match(map, /reviewing.md\) \| no/);
  for (const [event, groups] of Object.entries(metadata('hooks/hooks.json').hooks)) {
    for (const group of groups) {
      for (const handler of group.hooks) {
        assert.ok(
          map
            .split('\n')
            .some((line) => line.includes(event) && line.includes(handler.timeout + ' s')),
        );
      }
    }
  }
  assert.ok(map.includes('tools/list'));
  for (const { name, canonical, toolCount } of metadata('mcp-servers/_registry.json').servers) {
    const row = map.split('\n').find((line) => line.includes('/' + name + '/mcp-server/'));
    assert.ok(row.endsWith('| ' + (canonical ? 'yes' : 'no') + ' | ' + toolCount + ' |'), name);
  }
});

test('rejects inconsistent catalog declarations before replacing the map', (t) => {
  const { output, run, file } = fixture(t);
  mkdirSync(file('docs'));
  writeFileSync(output, 'preserve');
  for (const [path, change] of [
    ['mcp-servers/_registry.json', (data) => data.toolCount++],
    ['mcp-servers/_registry.json', (data) => (data.servers[0].canonical = false)],
    ['mcp-servers/_registry.json', (data) => (data.servers[0].supersedes = 'unrelated')],
    ['.claude-plugin/plugin.json', (data) => data.outputStyles.push('./output-styles/missing.md')],
  ]) {
    const data = metadata(path);
    change(data);
    writeFileSync(file(path), JSON.stringify(data));
    run(1);
    assert.equal(readFileSync(output, 'utf8'), 'preserve');
    writeFileSync(file(path), JSON.stringify(metadata(path)));
  }
});

test('checkout catalog checks and stages the map using the incoming registry', (t) => {
  const name = 'bitwarden-hardened-mcp';
  const dir = 'mcp-servers/' + name;
  const { file, output, run } = fixture(t, [{ name, mainEntry: 'mcp-server/src/index.ts' }]);
  symlinkSync(join(repo, 'node_modules'), file('node_modules'), 'junction');
  cpSync(join(repo, dir, 'evals'), file(dir + '/evals'), { recursive: true });
  const registry = file('mcp-servers/_registry.json');
  const guide = file(dir + '/mcp-server/README.md');
  const generate = (status, flag) => {
    const result = spawnSync(process.execPath, [file('bin/gen-mcp-registry.mjs'), flag], {
      cwd: tmpdir(),
      encoding: 'utf8',
      timeout: 20000,
    });
    assert.ifError(result.error);
    assert.equal(result.status, status, result.stderr || result.stdout);
    return result.stderr;
  };

  generate(0, '--guides');
  run(0, '--check');
  const current = readFileSync(output, 'utf8');
  const count = JSON.parse(readFileSync(registry, 'utf8')).toolCount;
  const row = '| hardened | yes | ' + count + ' |';
  const stale = current.replace(row, '| hardened | yes | 9999 |');
  assert.notEqual(stale, current);
  writeFileSync(output, stale);
  assert.match(generate(1, '--check'), /ARCHITECTURE.md/);
  assert.equal(readFileSync(output, 'utf8'), stale);
  generate(0, '--guides');
  assert.equal(readFileSync(output, 'utf8'), current);
  generate(0, '--check');

  writeFileSync(registry, 'old registry');
  const edited = readFileSync(guide, 'utf8') + 'old guide';
  writeFileSync(guide, edited);
  writeFileSync(output, 'local edit\n' + current);
  assert.match(generate(1, '--guides'), /ARCHITECTURE.md/);
  assert.equal(readFileSync(output, 'utf8'), 'local edit\n' + current);
  assert.equal(readFileSync(guide, 'utf8'), edited);
  assert.equal(readFileSync(registry, 'utf8'), 'old registry');

  rmSync(output);
  symlinkSync('../mcp-servers/_registry.json', output);
  assert.match(generate(1, '--guides'), /unlinked regular output/);
  assert.equal(readFileSync(registry, 'utf8'), 'old registry');
  assert.equal(readFileSync(guide, 'utf8'), edited);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => readFileSync(file, 'utf8');
const plugin = JSON.parse(read(join(root, '.claude-plugin/plugin.json')));
function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'catalog-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const path of ['bin/gen-codex-skills.mjs', 'bin/gen-harness-manifests.mjs', 'bin/lib',
    '.claude-plugin', '.codex-plugin', '.opencode', '.kimi-plugin', '.agents', 'policies', 'rules', ...plugin.skills]) {
    cpSync(join(root, path), join(dir, path), { recursive: true });
  }
  return dir;
}
function run(cwd, name, ...args) {
  return spawnSync(process.execPath, ['bin/gen-' + name + '.mjs', ...args], { cwd, encoding: 'utf8' });
}

test('every Claude entry has a portable directory and a source link', () => {
  for (const path of plugin.skills) {
    const dir = path.slice(2);
    const name = read(join(root, dir, 'SKILL.md')).match(/^name: ["']?([a-z0-9-]+)/m)[1];
    const text = read(join(root, '.agents/skills', name, 'SKILL.md'));
    assert.ok(text.includes('](../../../' + dir + '/SKILL.md)'));
    assert.doesNotMatch(text, /^compatibility:\s*\n|^source:/m);
    assert.match(text, /^metadata:\n  source:/m);
  }
  assert.ok(plugin.skills.includes('./paperclip-stage-verdict'));
  assert.ok(plugin.skills.includes('./mcp-estate-control-plane'));
});

test('check rejects altered metadata and never rewrites files', t => {
  const cwd = fixture(t);
  const file = join(cwd, '.kimi-plugin/plugin.json');
  const ok = run(cwd, 'harness-manifests', '--check');
  assert.equal(ok.status, 0, ok.stderr);
  const altered = JSON.stringify({ ...JSON.parse(read(file)), version: '0.0.0' });
  writeFileSync(file, altered);
  assert.equal(run(cwd, 'harness-manifests', '--check').status, 1);
  assert.equal(read(file), altered);
});

test('missing references fail both generators before writing', t => {
  const cwd = fixture(t);
  rmSync(join(cwd, '07-quality-and-verification/accessibility-gate.md'));
  for (const script of ['codex-skills', 'harness-manifests']) {
    const result = run(cwd, script);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /accessibility-gate.md/);
  }
});

test('unowned flat files survive refresh and collisions fail safely', t => {
  const cwd = fixture(t);
  const file = join(cwd, '.agents/skills/local.md');
  writeFileSync(file, 'local');
  const refresh = run(cwd, 'codex-skills');
  assert.equal(refresh.status, 0, refresh.stderr);
  assert.equal(read(file), 'local');
  const collision = join(cwd, '.agents/skills/01-operating-system.md');
  writeFileSync(collision, 'manual');
  assert.equal(run(cwd, 'codex-skills').status, 1);
  assert.equal(read(collision), 'manual');
});

test('category metadata routes every top-level document exactly once', async () => {
  const { discoverSkills } = await import('../bin/lib/skill-catalog.mjs');
  const { readdirSync } = await import('node:fs');
  const router = read(join(root, '_router.md'));
  for (const {dir, description, referencePaths} of discoverSkills(root)) {
    if (!/^\d\d-/.test(dir)) continue;
    assert.match(description, /^Use when /, dir);
    const docs = readdirSync(join(root, dir)).filter(name => name.endsWith('.md') && name !== 'SKILL.md');
    assert.deepEqual(referencePaths.slice().sort(), docs.map(file => dir + '/' + file).sort());
    const line = router.split('\n').find(line => line.startsWith('- **' + dir.slice(0, 2) + ' —'));
    assert.ok(line, dir);
    assert.deepEqual([...line.matchAll(/`([^`]+)`/g)].map(m => m[1]+'.md').sort(), docs.sort());
  }
});

test('project entries share client-neutral routing without assigning Codex to OpenCode', () => {
  const names = ['AGENTS.md', 'GEMINI.md', 'CLAUDE.md', 'CODEX.md'];
  const entries = names.map(file => read(join(root, file)));
  const blocks = entries.map(text => text.match(/^## Shared provider contract\n([\s\S]*?)\n\n/m)?.[1].trim());
  for (const block of blocks) {
    assert.ok(block?.includes('rules/agent-provider-policy.md'));
    assert.ok(block.includes('_router.md'));
    assert.equal(block, blocks[0]);
  }
  assert.doesNotMatch(entries[0], /this harness = Codex/);
});

test('both mirror layouts rebase sibling guides with anchors, leaving other URLs intact', t => {
  const cwd = fixture(t);
  const dir = '10-experience-and-design-system';
  const src = join(cwd, dir, 'SKILL.md');
  writeFileSync(src, read(src) + '\n[Tokens](./design-tokens.md#color) [More](https://example.org/design-tokens.md)\n');
  const result = run(cwd,'codex-skills');
  assert.equal(result.status, 0, result.stderr);
  for (const [file, prefix] of [[dir + '.md','../../'],['experience-and-design-system/SKILL.md','../../../']]) {
    const body = read(join(cwd, '.agents/skills', file));
    assert.ok(body.includes('[Tokens](' + prefix + dir + '/design-tokens.md#color)'));
    assert.ok(body.includes('[More](https://example.org/design-tokens.md)'));
  }
});

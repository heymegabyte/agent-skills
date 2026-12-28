import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const commands = [
  'bootstrap-status',
  'claude-bootstrap',
  'sync-claude',
  'ship',
  'deploy',
  'verify-production',
  'rollback',
  'fast-fix',
];
const read = (name) => readFileSync(name, 'utf8');
const guide = (name) => read('commands/' + name + '.md');

function project(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'portable release '));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const folder of ['control-plane', 'commands'])
    mkdirSync(join(cwd, '.claude', folder), { recursive: true });
  for (const file of [
    'control-plane/ccctl.mjs',
    ...commands.map((name) => 'commands/' + name + '.md'),
  ])
    copyFileSync(file, join(cwd, '.claude', file));
  const run = (args, env = {}) => {
    const result = spawnSync(process.execPath, ['.claude/control-plane/ccctl.mjs', ...args], {
      cwd,
      env: { HOME: cwd, ...env },
      encoding: 'utf8',
      timeout: 5000,
    });
    assert.ifError(result.error);
    assert.doesNotMatch(result.stdout + result.stderr, /PRIVATE_MARKER/);
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout);
  };
  return { cwd, run };
}
test('local diagnostics cannot prove provider authorization or report legacy credentials', (t) => {
  const { run } = project(t);
  for (const present of [false, true]) {
    const value = present ? 'PRIVATE_MARKER' : '   ';
    const result = run(['doctor'], {
      CLOUDFLARE_API_TOKEN: value,
      CLOUDFLARE_ACCOUNT_ID: value,
      CLOUDFLARE_API_KEY: 'PRIVATE_MARKER',
      CLOUDFLARE_EMAIL: 'PRIVATE_MARKER',
    });
    assert.deepEqual(result.env, { CLOUDFLARE_API_TOKEN: present, CLOUDFLARE_ACCOUNT_ID: present });
    assert.equal(result.authenticationVerified, false);
    assert.deepEqual(result.registrySites, []);
  }
});
test('documented bundle supports a pending site without a desktop registry', (t) => {
  const { cwd, run } = project(t);
  const manifest = JSON.parse(guide('claude-bootstrap').split('```json\n')[1].split('```')[0]);
  writeFileSync(join(cwd, '.claude/site.json'), JSON.stringify(manifest));
  writeFileSync(join(cwd, 'wrangler.toml'), 'name = "example-app"\nworkers_dev = false\n');
  writeFileSync(
    join(cwd, 'package.json'),
    JSON.stringify({
      packageManager: 'pnpm@10.0.0',
      scripts: { deploy: 'wrangler deploy', check: 'tsc' },
    }),
  );
  const target = run(['resolve']).target;
  assert.equal(target.prodUrl, 'https://app.example.com');
  assert.equal(target.verifyUrl, null);
  assert.equal(target.worker, 'example-app');
  assert.equal(target.deployCmd, 'pnpm run deploy');
  assert.ok(!target.source.includes('registry'));
  for (const [file, lane] of [
    ['public/icon.svg', 'fast'],
    ['src/page.ts', 'normal'],
    ['migrations/change.sql', 'high'],
  ]) {
    assert.equal(run(['plan', 'update icon', '--files', file]).risk.lane, lane);
  }
});
test('setup and recovery commands agree on scope and proof', () => {
  const docs = [
    ...commands.map(guide),
    read('control-plane/README.md'),
    read('control-plane/ARCHITECTURE.md'),
  ];
  for (const text of docs)
    assert.doesNotMatch(
      text,
      /settings\/settings\.template\.json|bootstrap\/setup\.sh|CLOUDFLARE_API_KEY|CLOUDFLARE_EMAIL|npx wrangler \*|gh \*|git \*/,
    );
  for (const command of commands)
    for (const source of ['claude-bootstrap', 'sync-claude'])
      assert.ok(guide(source).includes(command + '.md'), command);
  assert.match(guide('bootstrap-status'), /authenticationVerified/);
  assert.match(guide('verify-production'), /--revision/);
  assert.match(guide('rollback'), /--yes/);
  assert.match(guide('fast-fix'), /never downgrade/i);
});

test('both publication manifests carry the complete portable release bundle', () => {
  const paths = [
    'control-plane/README.md',
    'control-plane/ARCHITECTURE.md',
    'control-plane/ccctl.mjs',
    ...commands.map((name) => 'commands/' + name + '.md'),
  ];
  for (const files of [
    JSON.parse(read('package.json')).files,
    JSON.parse(read('jsr.json')).publish.include,
  ]) {
    for (const path of paths) assert.equal(files.filter((item) => item === path).length, 1, path);
    assert.ok(!files.includes('control-plane/sites.jsonc'));
  }
});

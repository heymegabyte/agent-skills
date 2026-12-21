import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  chmodSync, copyFileSync, linkSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync,
  rmSync, statSync, symlinkSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const old = ['4 categories,', '8 reference docs, 1 agents.'].join(' ');
const canonical = ['23 categories,', '151 reference docs, 55 agents.'].join(' ');

function fixture(t) {
  const base = mkdtempSync(join(realpathSync(tmpdir()), 'mirror-fixture-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const at = name => join(base, 'repo', name);
  const script = at('bin/sync-mirrors.mjs');
  mkdirSync(at('bin'), { recursive: true });
  copyFileSync(join(import.meta.dirname, '../bin/sync-mirrors.mjs'), script);
  const run = (...args) => spawnSync(process.execPath, [script, ...args], { cwd: base, encoding: 'utf8' });
  return { at, base, run, script };
}

test('unsupported options never activate mirror writes', t => {
  const { at, run } = fixture(t);
  writeFileSync(at('AGENTS.md'), old);
  assert.equal(run('--chek').status, 2);
  assert.equal(readFileSync(at('AGENTS.md'), 'utf8'), old);
});

test('preserves binary bytes, invalid UTF-8 and stack examples split across lines', t => {
  const { at, run } = fixture(t);
  const files = {
    'binary.dat': Buffer.concat([Buffer.from([0]), Buffer.from(old)]),
    'invalid.dat': Buffer.concat([Buffer.from(old), Buffer.from([255])]),
    'notes.md': Buffer.from('CF Workers + extras | PostHog\r\n | Sentry\n'),
  };
  for (const [name, bytes] of Object.entries(files)) writeFileSync(at(name), bytes);
  assert.equal(run().status, 0);
  for (const [name, bytes] of Object.entries(files)) assert.deepEqual(readFileSync(at(name)), bytes, name);
  assert.equal(run('--check').status, 0);
});

test('nested skills sync once without changing root skills, modes, links or delimiters', t => {
  const { at, base, run } = fixture(t);
  const external = join(base, 'external.md');
  const mirror = at('.devin/skills/SKILL.md');
  const bytes = '\ufeff  ' + old + '\r\n';
  mkdirSync(at('.devin/skills'), { recursive: true });
  mkdirSync(at('skills'));
  writeFileSync(at('skills/skip.md'), old);
  writeFileSync(external, bytes);
  chmodSync(external, 0o751);
  linkSync(external, mirror);
  symlinkSync(external, at('ignored.md'));
  assert.equal(run('--check').status, 1);
  assert.equal(readFileSync(mirror, 'utf8'), bytes);
  assert.equal(run().status, 0);
  assert.equal(readFileSync(external, 'utf8'), bytes);
  assert.equal(readFileSync(mirror, 'utf8'), bytes.replace(old, canonical));
  assert.equal(statSync(mirror).mode & 0o777, 0o751);
  assert.equal(readFileSync(at('skills/skip.md'), 'utf8'), old);
  assert.equal(run('--check').status, 0);
});

test('scan and rename errors return failure and preserve original files', t => {
  const { at, base, script } = fixture(t);
  const target = at('AGENTS.md');
  writeFileSync(target, old);
  for (const method of ['readFileSync', 'renameSync']) {
    const preload = join(base, 'fault.cjs');
    writeFileSync(preload, `
      const fs = require('node:fs');
      const original = fs.${method};
      fs.${method} = (...args) => {
        if (args.includes(${JSON.stringify(target)})) throw Error('fixture failure');
        return original(...args);
      };
      require('node:module').syncBuiltinESMExports();
    `);
    const result = spawnSync(process.execPath, ['--require', preload, script], { cwd: base, encoding: 'utf8' });
    assert.equal(result.status, 2, method);
    assert.match(result.stderr, /fixture failure/);
    assert.equal(readFileSync(target, 'utf8'), old);
    assert.deepEqual(readdirSync(at('')).sort(), ['AGENTS.md', 'bin']);
  }
});

test('normalizes managed text inside one line and retains surrounding YAML', t => {
  const { at, run } = fixture(t);
  const summary = ['CF Workers + legacy | PostHog', '| Sentry'].join('\t');
  const description = ['5', 'category product-building OS'].join('-');
  const target = at('recipe.yaml');
  writeFileSync(target, `description: "${description}"\r\nstack: "${summary}" # keep\r\n`);
  assert.equal(run().status, 0);
  const text = readFileSync(target, 'utf8');
  assert.ok(text.startsWith('description: "23-category product-building OS"\r\nstack: "CF Workers + Hono'));
  assert.ok(text.includes('ui.theme.tools'));
  assert.ok(text.endsWith('PostHog | Sentry" # keep\r\n'));
  assert.equal(run('--check').status, 0);
});

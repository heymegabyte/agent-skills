import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';

const valid = JSON.stringify({
  openapi: '3.1.0',
  info: { title: 'Demo', version: '1' },
  paths: {},
});
const parser =
  "exports.JSON_SCHEMA = {}; exports.load = (raw, options) => { if (options.schema !== exports.JSON_SCHEMA || !raw.includes('openapi:')) throw Error('schema'); return " +
  valid +
  '; };';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'forge # '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const path = (...parts) => join(root, ...parts);
  for (const name of ['bin/lib', 'forge-templates', 'tools'])
    mkdirSync(path(name), { recursive: true });
  for (const name of [
    'bin/forge-skill-from-openapi.mjs',
    'bin/lib/forge-model-docs.mjs',
    'forge-templates/client.ts.tpl',
    'forge-templates/command.md.tpl',
    'forge-templates/SKILL.md.tpl',
    'forge-templates/types.ts.tpl',
  ])
    copyFileSync(new URL('../' + name, import.meta.url), path(name));
  const install = (location, source) => {
    const dir = path(location, 'node_modules/js-yaml');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.js'), source);
  };
  const output = path('out');
  const run = (data, remote = false) => {
    writeFileSync(path('input'), data);
    const args = [];
    if (remote) {
      writeFileSync(
        path('fetch.mjs'),
        'globalThis.fetch = async () => new Response(Uint8Array.from(' +
          JSON.stringify([...data]) +
          '));',
      );
      args.push('--import', pathToFileURL(path('fetch.mjs')).href);
    }
    args.push(
      path('bin/forge-skill-from-openapi.mjs'),
      remote ? 'https://example.invalid/spec' : path('input'),
      output,
    );
    return spawnSync(process.execPath, args, {
      cwd: root,
      encoding: 'utf8',
      timeout: 15000,
      env: { HOME: root, VOLTA_HOME: path('volta'), PATH: path('tools') },
    });
  };
  return { path, install, run, output };
}

test('reject malformed UTF-8 in local files and fetched bytes before writing', (t) => {
  const { run, output } = fixture(t);
  const bytes = Buffer.from(valid);
  bytes[valid.indexOf('Demo')] = 255;
  for (const remote of [false, true]) {
    const result = run(bytes, remote);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /UTF-8/);
    assert.equal(existsSync(output), false);
  }
});

test('JSON with a BOM bypasses a broken optional module', (t) => {
  const { install, run } = fixture(t);
  install('.', "throw Error('should never load')");
  const result = run('\ufeff' + valid);
  assert.equal(result.status, 0, result.stderr);
});

test('a selected parser failure cannot fall through to a global parser', (t) => {
  const { install, run, output } = fixture(t);
  install('volta/tools/image/packages/js-yaml/lib', parser);
  for (const source of [
    "require('./missing-child.cjs')",
    "throw Error('bad installation')",
    "exports.JSON_SCHEMA = {}; exports.load = () => { throw Error('bad document'); }",
  ]) {
    install('.', source);
    const result = run('openapi: 3.1.0');
    assert.equal(result.status, 1);
    assert.match(result.stderr, /missing-child|bad installation|bad document/);
    assert.equal(existsSync(output), false);
  }
});

test('Volta fallback loads the selected parser with JSON schema', (t) => {
  const { install, run } = fixture(t);
  install('volta/tools/image/packages/js-yaml/lib', parser);
  const result = run('openapi: 3.1.0');
  assert.equal(result.status, 0, result.stderr);
});

test('npm global fallback handles a root with spaces', (t) => {
  const { install, path, run } = fixture(t);
  install('global', parser);
  writeFileSync(path('tools/npm'), '#!/bin/sh\nprintf "%s\\n" "$HOME/global/node_modules"\n', {
    mode: 0o755,
  });
  const result = run('openapi: 3.1.0');
  assert.equal(result.status, 0, result.stderr);
});

test('a local parser wins even with a broken Volta installation', (t) => {
  const { install, run } = fixture(t);
  install('.', parser);
  install('volta/tools/image/packages/js-yaml/lib', "throw Error('unexpected fallback')");
  const result = run(Buffer.from('openapi: 3.1.0'), true);
  assert.equal(result.status, 0, result.stderr);
});

test('incompatible parser exports fail before creating output', (t) => {
  const { install, output, run } = fixture(t);
  install('.', 'exports.load = () => ({});');
  const result = run('openapi: 3.1.0');
  assert.equal(result.status, 1);
  assert.match(result.stderr, /JSON_SCHEMA/);
  assert.equal(existsSync(output), false);
});

test('an unknown template slot fails before publishing even the first file', (t) => {
  for (const file of ['SKILL.md.tpl', 'types.ts.tpl', 'client.ts.tpl', 'command.md.tpl']) {
    const { path, run, output } = fixture(t);
    writeFileSync(path('forge-templates', file), '{{constructor}}');
    const result = run(JSON.stringify({
      ...JSON.parse(valid), paths: { '/items': { get: { responses: {} } } },
    }));
    assert.equal(result.status, 1, file);
    assert.match(result.stderr, /Unknown template field constructor/);
    assert.equal(existsSync(output), false);
  }
});

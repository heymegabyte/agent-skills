/**
 * @module test/server-info
 * @description Pins the `initialize` handshake identity to the package manifest.
 *
 * `SERVER_INFO.version` cannot be imported from `package.json` (the JSON lives
 * outside `rootDir`), so it is duplicated in `src/index.ts`. This test is the
 * guard that keeps the copy honest: bumping `package.json` without bumping the
 * constant — or the reverse — fails here instead of shipping a server that
 * reports the wrong version to every MCP client.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync, readFileSync, mkdtempSync, symlinkSync, writeFileSync, rmSync } from 'node:fs';
import { describe, it } from 'node:test';
import { SERVER_INFO } from '../src/index.js';

/** Resolve the manifest from either the source test or its compiled output. */
const sourceManifest = new URL('../package.json', import.meta.url);
const manifestUrl = existsSync(sourceManifest) ? sourceManifest : new URL('../../package.json', import.meta.url);
const manifest = JSON.parse(
  readFileSync(manifestUrl, 'utf8'),
) as { name: string; version: string };

describe('server info', () => {
  it('reports the package name', () => {
    assert.equal(SERVER_INFO.name, manifest.name);
  });

  it('reports the package version', () => {
    assert.equal(
      SERVER_INFO.version,
      manifest.version,
      'SERVER_INFO.version drifted from package.json — bump both',
    );
  });
});

it('starts through a bin symlink and stays inert in a different index.js', t => {
  const dir = mkdtempSync(join(tmpdir(), 'projectsites-entry-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const entry = new URL('../src/index.js', import.meta.url);
  const bin = join(dir, 'projectsites-mcp');
  symlinkSync(fileURLToPath(entry), bin);
  const importer = join(dir, 'index.js');
  writeFileSync(importer, 'import(' + JSON.stringify(entry.href) + ');');
  for (const path of [bin, importer]) {
    const child = spawnSync(process.execPath, [path], { encoding: 'utf8', input: '', timeout: 5000, env: {} });
    assert.equal(child.status, 0, child.stderr);
    assert.equal(child.stdout, '');
    assert.equal(child.stderr.includes('tools on stdio'), path === bin);
  }
});

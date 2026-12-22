import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { platformMembers, verifyArchive, verifyJsrCatalog } from '../bin/lib/package-inventory.mjs';
import { discoverSkills } from '../bin/lib/skill-catalog.mjs';

const root = resolve(import.meta.dirname, '..');
const read = (name) => JSON.parse(readFileSync(join(root, name), 'utf8'));
const jsr = read('jsr.json');
const npm = read('package.json');

test('JSR includes every catalog skill and reference and exports the same documents', async () => {
  const { matchesGlob } = await import('node:path');
  const docs = discoverSkills(root).flatMap((skill) => [skill.path, ...skill.referencePaths]);
  assert.deepEqual(
    docs.filter((path) => !jsr.publish.include.some((pattern) => matchesGlob(path, pattern))),
    [],
  );
  assert.equal(jsr.name, npm.name);
  assert.equal(jsr.version, npm.version);
  assert.deepEqual(Object.keys(jsr.exports).sort(), Object.keys(npm.exports).sort());
  for (const [key, entry] of Object.entries(jsr.exports)) {
    const { default: url } = await import(pathToFileURL(join(root, entry)).href);
    assert.equal(url.href, pathToFileURL(join(root, npm.exports[key])).href);
    assert.equal(readFileSync(url).equals(readFileSync(join(root, npm.exports[key]))), true);
  }
});

test('reject missing JSR sources and inconsistent package identity or exports', () => {
  const files = read('.codex-plugin/plugin.json').files;
  verifyJsrCatalog(jsr, npm, files);
  for (const override of [
    { name: 'other' },
    { version: '0.0.0' },
    { exports: { '.': './jsr/router.ts' } },
  ])
    assert.throws(() => verifyJsrCatalog({ ...jsr, ...override }, npm, files), /differ/);
  const incomplete = {
    ...jsr,
    publish: { include: jsr.publish.include.filter((entry) => !entry.startsWith('28-')) },
  };
  assert.throws(() => verifyJsrCatalog(incomplete, npm, files), /28-cf-integrations-reference/);
});

test('a matching include cannot override excluded documents', () => {
  for (const pattern of ['_router.md', '28-*/**', '28-cf-integrations-reference/']) {
    const publish = { ...jsr.publish, exclude: [pattern] };
    assert.throws(
      () => verifyJsrCatalog({ ...jsr, publish }, npm, ['28-cf-integrations-reference/SKILL.md']),
      /Missing JSR/,
    );
  }
});

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'inventory '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const source = join(dir, 'source');
  const unpacked = join(dir, 'package');
  const names = ['GUIDE.md', '.client/rules/one.md', '.client/rules/two\nlines.md'];
  for (const base of [source, unpacked]) {
    mkdirSync(join(base, '.client/rules'), { recursive: true });
    for (const name of names) writeFileSync(join(base, name), Buffer.from([0, 1, 255]));
  }
  const variants = [{ path: 'GUIDE.md' }, { path: '.client/' }];
  const files = names.map((path) => ({ path }));
  return { source, unpacked, names, variants, files };
}

test('tracked variants include nested files, ignore local notes and detect deleted members', (t) => {
  const { source, unpacked, variants, names, files } = fixture(t);
  const git = (args) =>
    execFileSync('git', args, {
      cwd: source,
      env: {
        PATH: process.env.PATH,
        HOME: source,
        GIT_CONFIG_NOSYSTEM: '1',
      },
    });
  assert.deepEqual(platformMembers(source, variants), new Set(names));
  git(['init', '-q']);
  git(['add', '.']);
  writeFileSync(join(source, '.client/notes'), 'untracked');
  rmSync(join(source, names[2]));
  const required = platformMembers(source, variants);
  assert.deepEqual(required, new Set(names));
  assert.throws(
    () => verifyArchive(source, unpacked, required, files),
    /"missing": \[\s+"\.client/,
  );
  assert.throws(() => platformMembers(source, [{ path: 'absent/' }]), /untracked/);
});

test('archive inventory detects missing, unlisted and equal-length binary substitutions', (t) => {
  const { source, unpacked, variants, names, files } = fixture(t);
  const required = platformMembers(source, variants);
  verifyArchive(source, unpacked, required, files);
  writeFileSync(join(unpacked, names[0]), Buffer.from([0, 1, 254]));
  rmSync(join(unpacked, names[1]));
  assert.throws(
    () => verifyArchive(source, unpacked, required, files.slice(0, 2)),
    (error) => {
      const report = JSON.parse(error.message);
      assert.deepEqual(report.changed, [names[0]]);
      assert.deepEqual(report.excluded.sort(), names.slice(1).sort());
      assert.deepEqual(report.missing, []);
      return true;
    },
  );
});

test('reject Python caches anywhere in the release inventory', (t) => {
  const { source, unpacked, variants, files } = fixture(t);
  const required = platformMembers(source, variants);
  for (const path of ['bin/lib/__pycache__/extra', 'bin/module.pyc', 'tmp.pyo']) {
    assert.throws(
      () => verifyArchive(source, unpacked, required, [...files, { path }]),
      /Python cache/,
    );
  }
});

test('verify optional archive members even when the required list is smaller', (t) => {
  const { source, unpacked, names, files } = fixture(t);
  const required = new Set([names[0]]);
  verifyArchive(source, unpacked, required, files);
  writeFileSync(join(unpacked, names[1]), Buffer.from([0, 2, 255]));
  assert.throws(
    () => verifyArchive(source, unpacked, required, files),
    /"changed": \[\s+"\.client/,
  );
  rmSync(join(unpacked, names[1]));
  assert.throws(
    () => verifyArchive(source, unpacked, required, files),
    /"excluded": \[\s+"\.client/,
  );
});

test('reject duplicates, invalid member names and unlisted extracted files', (t) => {
  const { source, unpacked, names, files } = fixture(t);
  for (const path of [
    names[0],
    '..',
    'one/../file',
    'one//two',
    '/root',
    './file',
    'a\\b',
    'drive:file',
    '',
  ]) {
    assert.throws(() => verifyArchive(source, unpacked, [], [...files, { path }]), /archive path/);
  }
  assert.throws(() => verifyArchive(source, unpacked, ['../member'], files), /archive path/);
  writeFileSync(join(unpacked, 'extra'), 'unreported');
  assert.throws(() => verifyArchive(source, unpacked, [], files), /extra/);
  writeFileSync(join(unpacked, '.env.private-marker'), 'fixture');
  assert.throws(
    () => verifyArchive(source, unpacked, [], files),
    (error) => {
      assert.match(error.message, /Local configuration/);
      assert.doesNotMatch(error.message, /private-marker/);
      return true;
    },
  );
});

test('reject links in extracted trees and source parent paths', async (t) => {
  const { symlinkSync, renameSync } = await import('node:fs');
  const { source, unpacked, names, files } = fixture(t);
  for (const base of [source, unpacked]) {
    const path = join(base, '.client');
    renameSync(path, path + '-moved');
    symlinkSync(path + '-moved', path, 'dir');
    assert.throws(() => verifyArchive(source, unpacked, names, files), /regular|directory/);
    rmSync(path);
    renameSync(path + '-moved', path);
  }
});

test('consumer checks cover every packed file and tolerate generated shims', async (t) => {
  const { verifyInstalled } = await import('../bin/lib/package-inventory.mjs');
  const { source, unpacked, names, files } = fixture(t);
  const packed = verifyArchive(source, unpacked, [names[0]], files);
  assert.equal(packed.size, names.length);
  writeFileSync(join(source, 'installer-generated'), 'shim');
  verifyInstalled(unpacked, source, packed);
  writeFileSync(join(source, names[2]), Buffer.from([0, 9, 255]));
  assert.throws(() => verifyInstalled(unpacked, source, packed), /Installed package mismatch/);
  rmSync(join(source, names[2]));
  assert.throws(() => verifyInstalled(unpacked, source, packed), /Installed package mismatch/);
  assert.throws(() => verifyArchive(source, unpacked, [], []), /Empty archive/);
});

test('selected Git files remain required even when missing from both npm inventories', async (t) => {
  const { releaseSources } = await import('../bin/lib/package-inventory.mjs');
  const { symlinkSync } = await import('node:fs');
  const { source, unpacked, names, files } = fixture(t);
  const patterns = ['GUIDE.md', '.client/**', '!.client/excluded.md'];
  assert.deepEqual(releaseSources(source, patterns), new Set(['GUIDE.md']));
  const git = (...args) =>
    execFileSync('git', args, {
      cwd: source,
      env: { PATH: process.env.PATH, HOME: source, GIT_CONFIG_NOSYSTEM: '1' },
    });
  git('init', '-q');
  writeFileSync(join(source, '.client/excluded.md'), 'excluded');
  symlinkSync('../GUIDE.md', join(source, '.client/alias.md'));
  git('add', '.');
  const required = releaseSources(source, patterns);
  assert.deepEqual(required, new Set(names));
  rmSync(join(unpacked, names[1]));
  assert.throws(
    () =>
      verifyArchive(
        source,
        unpacked,
        required,
        files.filter((f) => f.path !== names[1]),
      ),
    /"excluded": \[\s+"\.client/,
  );
  rmSync(join(source, names[1]));
  assert.deepEqual(releaseSources(source, patterns), required);
});

test('archive membership excludes local files even when the source bytes match', (t) => {
  const { source, unpacked, names, files } = fixture(t);
  const git = (...args) =>
    execFileSync('git', args, {
      cwd: source,
      env: { PATH: process.env.PATH, HOME: source, GIT_CONFIG_NOSYSTEM: '1' },
    });
  git('init', '-q');
  git('add', '.');
  const local = '.client/rules/private-note.md';
  for (const base of [source, unpacked]) writeFileSync(join(base, local), 'synthetic');
  const members = [...files, { path: local }];
  const reject = (required) =>
    assert.throws(
      () => verifyArchive(source, unpacked, required, members),
      (error) => {
        assert.match(error.message, /untracked/i);
        assert.doesNotMatch(error.message, /private-note/);
        return true;
      },
    );
  reject(names);
  writeFileSync(join(source, '.gitignore'), local + '\n');
  reject([...names, local]);
  git('add', '-N', '-f', local);
  reject(names);
  git('add', '-f', local);
  assert.ok(verifyArchive(source, unpacked, names, members).has(local));
  const blob = git('rev-parse', ':' + local)
    .toString()
    .trim();
  git('update-index', '--cacheinfo', '120000,' + blob + ',' + local);
  reject(names);
  git('add', '-f', local);
  execFileSync('git', ['update-index', '--index-info'], {
    cwd: source,
    env: { PATH: process.env.PATH, HOME: source, GIT_CONFIG_NOSYSTEM: '1' },
    input: `0 ${'0'.repeat(blob.length)}\t${local}\n100644 ${blob} 2\t${local}\n`,
  });
  reject(names);
  git('add', '-f', local);
  const dependency = 'node_modules/fixture/package.json';
  for (const base of [source, unpacked]) {
    mkdirSync(join(base, 'node_modules/fixture'), { recursive: true });
    writeFileSync(join(base, dependency), '{}');
  }
  assert.ok(
    verifyArchive(source, unpacked, names, [...members, { path: dependency }]).has(dependency),
  );
});

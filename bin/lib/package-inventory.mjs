import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join, matchesGlob, posix } from 'node:path';

const file = (path) => lstatSync(path, { throwIfNoEntry: false })?.isFile();

export function platformMembers(root, variants) {
  if (!Array.isArray(variants) || !variants.length) throw new Error('Empty platform inventory');
  const tracked = existsSync(join(root, '.git'))
    ? execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 8388608 })
        .split('\0')
        .filter(Boolean)
    : null;
  const members = new Set();
  for (const { path } of variants) {
    const directory = path.endsWith('/');
    const name = directory ? path.slice(0, -1) : path;
    if (
      /[\\:\0]/.test(name) ||
      name.split('/').some((part) => !part || part === '.' || part === '..')
    )
      throw new Error('Invalid platform path ' + path);
    const found = tracked
      ? tracked.filter((item) => (directory ? item.startsWith(path) : item === path))
      : directory
        ? readdirSync(join(root, name), { recursive: true })
            .map((entry) => path + entry.split('\\').join('/'))
            .filter((item) => file(join(root, item)))
        : [path];
    if (!found.length) throw new Error('Empty or untracked platform path ' + path);
    for (const member of found) members.add(member);
  }
  return members;
}

export function verifyJsrCatalog(manifest, npm, documents) {
  if (manifest.name !== npm.name || manifest.version !== npm.version)
    throw new Error('Package identity differs between JSR and npm');
  const entries = Object.keys(npm.exports);
  if (
    Object.keys(manifest.exports).length !== entries.length ||
    entries.some((key) => !Object.hasOwn(manifest.exports, key))
  )
    throw new Error('JSR and npm export names differ');
  const paths = [...documents, ...Object.values(npm.exports), ...Object.values(manifest.exports)];
  const { include, exclude = [] } = manifest.publish;
  const matches = (path, pattern) => {
    const normalized = posix.normalize(pattern).replace(/\/$/, '');
    return matchesGlob(path, normalized) || matchesGlob(path, normalized + '/**');
  };
  const missing = paths
    .map((path) => posix.normalize(path))
    .filter(
      (path) =>
        !include.some((pattern) => matches(path, pattern)) ||
        exclude.some((pattern) => matches(path, pattern)),
    );
  if (missing.length) throw new Error('Missing JSR catalog sources: ' + missing.join(', '));
}

function checkPath(path) {
  if (typeof path !== 'string') throw new Error('Invalid archive path');
  const parts = path.split('/');
  if (parts.some((part) => /^\.(?:env|dev\.vars)(?:\.|$)/i.test(part)))
    throw new Error('Local configuration in archive');
  if (/[\\:\0]/.test(path) || parts.some((part) => !part || part === '.' || part === '..'))
    throw new Error('Invalid archive path');
  if (parts.includes('__pycache__') || /\.py[co]$/.test(path))
    throw new Error('Python cache in archive ' + path);
}

function extractedFiles(root) {
  const paths = new Set();
  function walk(prefix) {
    for (const entry of readdirSync(join(root, prefix), { withFileTypes: true })) {
      const path = prefix + entry.name;
      checkPath(path);
      if (entry.isDirectory()) walk(path + '/');
      else if (entry.isFile()) paths.add(path);
      else throw new Error('Expected a regular archive member: ' + path);
    }
  }
  walk('');
  return paths;
}

// Inspect each ancestor before testing the leaf. A regular leaf alone cannot
// distinguish a real directory from a link into a different package.
function regularFiles(root) {
  const directories = new Set();
  return (path) => {
    const parts = path.split('/');
    let dir = root;
    for (const part of ['', ...parts.slice(0, -1)]) {
      dir = join(dir, part);
      if (directories.has(dir)) continue;
      const stat = lstatSync(dir, { throwIfNoEntry: false });
      if (!stat) return false;
      if (!stat.isDirectory()) throw new Error('Expected a directory: ' + dir);
      directories.add(dir);
    }
    return file(join(root, path));
  };
}

export function verifyArchive(root, unpacked, required, files) {
  if (!Array.isArray(files) || !files.length) throw new Error('Empty archive inventory');
  const packed = new Set();
  for (const entry of files) {
    const path = entry?.path;
    checkPath(path);
    if (packed.has(path)) throw new Error('Duplicate archive path: ' + path);
    packed.add(path);
  }
  const expected = new Set([...required, ...packed]);
  for (const path of expected) checkPath(path);
  if (!lstatSync(unpacked).isDirectory()) throw new Error('Expected an unpacked directory');
  const actual = extractedFiles(unpacked);
  const unexpected = [...actual].filter((path) => !packed.has(path));
  const sourceFile = regularFiles(root);
  const missing = [];
  const excluded = [];
  const changed = [];
  for (const path of expected) {
    const present = sourceFile(path);
    if (!present) missing.push(path);
    if (!packed.has(path) || !actual.has(path)) excluded.push(path);
    else if (present && !readFileSync(join(unpacked, path)).equals(readFileSync(join(root, path))))
      changed.push(path);
  }
  if (missing.length || excluded.length || changed.length || unexpected.length)
    throw new Error(
      JSON.stringify({ status: 'fail', missing, excluded, changed, unexpected }, null, 2),
    );
  return packed;
}

// npm may add dependency shims. Verify all declared members before running
// installed commands without treating installer-generated files as source.
export function verifyInstalled(unpacked, installed, packed) {
  if (!packed.size) throw new Error('Empty archive inventory');
  const installedFile = regularFiles(installed);
  for (const path of packed) {
    checkPath(path);
    if (
      !installedFile(path) ||
      !readFileSync(join(unpacked, path)).equals(readFileSync(join(installed, path)))
    )
      throw new Error('Installed package mismatch: ' + path);
  }
}

// Match this repository's explicit files and positive globs with final exclusions.
// Use index modes so deleted regular files still count and Git link aliases do not.
export function releaseSources(root, patterns) {
  const excluded = patterns.filter((p) => p.startsWith('!')).map((p) => p.slice(1));
  const selected = patterns.filter((p) => !p.startsWith('!'));
  const included = (path) => !excluded.some((pattern) => matchesGlob(path, pattern));
  const glob = (p) => /[*?{\[]/.test(p);
  const globs = selected.filter(glob);
  const sources = new Set(selected.filter((p) => !glob(p) && included(p)));
  if (!existsSync(join(root, '.git'))) return sources;
  const index = execFileSync('git', ['ls-files', '--stage', '-z'], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 8388608,
  });
  for (const entry of index.split('\0')) {
    if (!entry.startsWith('100')) continue;
    const path = entry.slice(entry.indexOf('\t') + 1);
    if (globs.some((pattern) => matchesGlob(path, pattern)) && included(path)) sources.add(path);
  }
  return sources;
}

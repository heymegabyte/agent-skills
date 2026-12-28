import { isDeepStrictEqual } from 'node:util';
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

// npm may include local files under a published directory, even when Git ignores them.
function indexedSources(root) {
  if (!lstatSync(join(root, '.git'), { throwIfNoEntry: false })) return null;
  const git = (args) =>
    execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 8388608 }).split('\0');
  const sources = new Set();
  for (const entry of git(['ls-files', '--stage', '-z'])) {
    const tab = entry.indexOf('\t');
    if (tab > 0 && /^100(?:644|755) [a-f0-9]+ 0$/.test(entry.slice(0, tab)))
      sources.add(entry.slice(tab + 1));
  }
  // git add -N creates a stage-zero placeholder without adding the content.
  const pending = git([
    'diff-files',
    '--name-only',
    '--diff-filter=A',
    '--ita-invisible-in-index',
    '-z',
  ]);
  for (const path of pending) sources.delete(path);
  return sources;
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
  const indexed = indexedSources(root);
  if (indexed) {
    for (const path of packed) {
      if (!path.startsWith('node_modules/') && !indexed.has(path))
        throw new Error('Untracked or unresolved project file in archive');
    }
  }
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
  for (const path of indexedSources(root) ?? []) {
    if (globs.some((pattern) => matchesGlob(path, pattern)) && included(path)) sources.add(path);
  }
  return sources;
}

// Model this repository's registry-only npm v3 layout. Resolve dependencies
// from the closest node_modules ancestor, including scoped parents.
function resolveLocked(packages, parent, name) {
  if (!/^(?:@[\w.-]+\/)?[\w-][\w.-]*$/.test(name)) throw new Error('Invalid dependency name');
  for (;;) {
    const path = (parent ? parent + '/' : '') + 'node_modules/' + name;
    if (Object.hasOwn(packages, path)) return path;
    if (!parent) throw new Error('Missing locked dependency: ' + name);
    parent = parent.slice(0, Math.max(0, parent.lastIndexOf('/node_modules/')));
  }
}

function checkRoot(manifest, lock) {
  if (lock?.lockfileVersion !== 3 || !lock.packages?.[''])
    throw new Error('Expected npm lockfile version 3');
  const root = lock.packages[''];
  for (const field of [
    'name',
    'version',
    'license',
    'bin',
    'bundleDependencies',
    'dependencies',
    'devDependencies',
  ]) {
    if (
      !isDeepStrictEqual(manifest[field], root[field]) ||
      (['name', 'version'].includes(field) && manifest[field] !== lock[field])
    )
      throw new Error('Lock root mismatch: ' + field);
  }
  for (const field of ['dependencies', 'devDependencies']) {
    for (const [name, version] of Object.entries(root[field] ?? {})) {
      const entry = lock.packages[resolveLocked(lock.packages, '', name)];
      if (entry.version !== version || Boolean(entry.dev) !== (field === 'devDependencies'))
        throw new Error('Lock direct dependency mismatch: ' + name);
    }
  }
}

export function verifyBundleLock(manifest, lock, unpacked, packed) {
  checkRoot(manifest, lock);
  const { packages } = lock;
  const expected = new Map();
  function visit(parent, name) {
    const path = resolveLocked(packages, parent, name);
    if (expected.has(path)) return;
    const entry = packages[path];
    if (entry.inBundle !== true || entry.dev || entry.link)
      throw new Error('Invalid bundle metadata: ' + path);
    expected.set(path, name);
    for (const child of Object.keys(entry.dependencies ?? {})) visit(path, child);
  }
  for (const name of manifest.bundleDependencies) {
    if (!Object.hasOwn(manifest.dependencies, name)) throw new Error('Unknown bundle dependency');
    visit('', name);
  }
  for (const [path, entry] of Object.entries(packages)) {
    if (entry.inBundle && !expected.has(path)) throw new Error('Unexpected bundle entry: ' + path);
  }
  for (const path of packed) {
    if (!path.startsWith('node_modules/')) continue;
    const offset = path.lastIndexOf('/node_modules/') + 1;
    const name = path.slice(offset).match(/^node_modules\/(?:@[^/]+\/)?[^/]+(?=\/)/)?.[0];
    if (!name || !expected.has(path.slice(0, offset) + name))
      throw new Error('Unexpected packed dependency: ' + path);
  }
  const regular = regularFiles(unpacked);
  for (const [path, name] of expected) {
    const file = path + '/package.json';
    if (!packed.has(file) || !regular(file)) throw new Error('Missing bundled manifest: ' + path);
    const actual = JSON.parse(readFileSync(join(unpacked, file), 'utf8'));
    if (actual.name !== name) throw new Error('Bundled name mismatch: ' + path);
    const entry = packages[path];
    for (const field of ['version', 'license', 'engines', 'dependencies']) {
      const fallback = field === 'dependencies' ? {} : undefined;
      if (!isDeepStrictEqual(actual[field] ?? fallback, entry[field] ?? fallback))
        throw new Error('Bundled ' + field + ' mismatch: ' + path);
    }
  }
  return expected.size;
}

export function harnessMembers(path, manifest) {
  const seen = new Set();
  function paths(key, prefix = '') {
    const entries = manifest[key];
    const invalid = () => new Error('Invalid ' + key + ' in ' + path);
    if (!Array.isArray(entries) || !entries.length) throw invalid();
    return Array.from(entries, entry => {
      const file = key === 'skills' ? entry?.path : entry;
      if (typeof file !== 'string' || !file.startsWith(prefix)) throw invalid();
      const member = file.slice(prefix.length);
      if (/[:\\\x00-\x1f]/.test(member) || seen.has(member) ||
          member.split('/').some(part => !part || part !== part.trim() || part === '.' || part === '..')) throw invalid();
      seen.add(member);
      return member;
    });
  }
  if (path === '.codex-plugin/plugin.json') return paths('files');
  if (path === '.kimi-plugin/plugin.json') return paths('skills', '../');
  if (path === '.opencode/config.json') return [...paths('instructions'), ...paths('skills')];
  throw new Error('Unknown harness manifest ' + path);
}

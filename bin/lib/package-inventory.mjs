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

export function verifyArchive(root, unpacked, required, files) {
  const packed = new Set(files.map((entry) => entry.path));
  for (const path of packed) {
    if (path.split('/').some((part) => /^\.(?:env|dev\.vars)(?:\.|$)/i.test(part)))
      throw new Error('Local configuration in archive');
    if (path.split('/').includes('__pycache__') || /\.py[co]$/.test(path))
      throw new Error('Python cache in archive ' + path);
  }
  const missing = [];
  const excluded = [];
  const changed = [];
  for (const path of required) {
    const source = join(root, path);
    const member = join(unpacked, path);
    const present = file(source);
    if (!present) missing.push(path);
    if (!packed.has(path) || !file(member)) excluded.push(path);
    else if (present && !readFileSync(member).equals(readFileSync(source))) changed.push(path);
  }
  if (missing.length || excluded.length || changed.length)
    throw new Error(JSON.stringify({ status: 'fail', missing, excluded, changed }, null, 2));
}

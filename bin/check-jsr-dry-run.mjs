import { requiredReferences } from './check-reference-pointers.mjs';
import { execFileSync, spawnSync } from 'node:child_process';
import { lstatSync, readFileSync, readlinkSync } from 'node:fs';
import { join, posix, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { verifyJsrCatalog } from './lib/package-inventory.mjs';

export function selectedFiles(root, { publish }, tracked) {
  const selected = new Set();
  const exclusions = new Set(publish.exclude ?? []);
  const aliases = new Map();
  for (const path of tracked) {
    if (!publish.include.some((pattern) => posix.matchesGlob(path, pattern))) continue;
    const source = join(root, path);
    const stat = lstatSync(source);
    if (stat.isFile()) {
      selected.add(path);
      continue;
    }
    if (!stat.isSymbolicLink() || !/^agents\/[^/]+\.md$/.test(path) || !exclusions.delete(path))
      throw new Error('Unsupported member or undeclared alias ' + path);
    aliases.set(path, readlinkSync(source));
  }
  if (exclusions.size) throw new Error('Unexpected exclusion ' + [...exclusions].join(', '));
  for (const [alias, target] of aliases) {
    if (!/^[^/\\]+\.md$/.test(target) || !selected.has('agents/' + target))
      throw new Error('Missing canonical target for ' + alias);
  }
  if (!selected.size) throw new Error('Empty tracked inventory');
  return selected;
}

export function compareSimulation(root, manifest, expected, output) {
  const lines = output.trimEnd().split(/\r?\n/);
  const header = 'Simulating publish of ' + manifest.name + '@' + manifest.version + ' with files:';
  const start = lines.indexOf(header);
  if (start < 0 || lines.pop() !== 'Success Dry run complete')
    throw new Error('Incomplete or unexpected Deno dry run');
  const actual = new Set();
  for (const line of lines.slice(start + 1)) {
    const match = /^ +((?:file:).*?) \([0-9.]+[A-Za-z]+\)$/.exec(line);
    if (!match) throw new Error('Unexpected dry-run row ' + line);
    const path = relative(root, fileURLToPath(match[1])).replaceAll('\\', '/');
    if (actual.has(path)) throw new Error('Duplicate dry-run member ' + path);
    actual.add(path);
  }
  const missing = [...expected.difference(actual)];
  const unexpected = [...actual.difference(expected)];
  if (missing.length || unexpected.length) throw new Error(JSON.stringify({ missing, unexpected }));
  return actual.size;
}

if (import.meta.main) {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const read = (file) => JSON.parse(readFileSync(join(root, file), 'utf8'));
  const manifest = read('jsr.json');
  const docs = [...read('.codex-plugin/plugin.json').files, ...requiredReferences(root)];
  const npm = read('package.json');
  verifyJsrCatalog(manifest, npm, docs);
  const tracked = execFileSync('git', ['ls-files', '-z'], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 8388608,
  });
  const expected = selectedFiles(root, manifest, tracked.split('\0').filter(Boolean));
  for (const file of [...docs, ...Object.values(npm.exports), ...Object.values(manifest.exports)]) {
    if (!expected.has(posix.normalize(file))) throw new Error('Untracked JSR catalog source ' + file);
  }
  const result = spawnSync(
    'deno',
    ['publish', '--dry-run', '--config', 'jsr.json', '--allow-dirty'],
    {
      cwd: root,
      encoding: 'utf8',
      env: { ...process.env, NO_COLOR: '1', DENO_NO_UPDATE_CHECK: '1' },
      timeout: 120000,
      maxBuffer: 8388608,
    },
  );
  if (result.error) throw result.error;
  const report = result.stderr + result.stdout;
  process.stderr.write(report);
  if (result.status !== 0) throw new Error('Deno simulation failed');
  const count = compareSimulation(root, manifest, expected, report);
  console.log('Verified ' + count + ' JSR files against the Git inventory');
}

#!/usr/bin/env node
// Rebuild only the derived guide. Run from any directory with --write.
import { chmodSync, lstatSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { isUtf8 } from 'node:buffer';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));

function source(name) {
  const path = join(root, name);
  if (!lstatSync(path).isFile()) throw new Error('Expected a regular file at ' + name);
  const data = readFileSync(path);
  if (!isUtf8(data) || data.includes(0) || !data.toString('utf8').trim())
    throw new Error('Expected nonempty UTF-8 text at ' + name);
  return data;
}

function sync(args) {
  if (args.length > 1 || !['--write', '--check'].includes(args[0] ?? '--check')) {
    console.error('Usage: node bin/sync-llms.mjs [--check | --write]');
    return 2;
  }
  const output = join(root, 'llms-full.txt');
  const existing = lstatSync(output, { throwIfNoEntry: false });
  if (existing && !existing.isFile()) throw new Error('Expected a regular file at llms-full.txt');
  const index = source('llms.txt');
  const separator = index.at(-1) === 10 ? '\n' : '\n\n';
  const expected = Buffer.concat([
    index,
    Buffer.from(separator + '## Full Conventions\n\n'),
    source('CONVENTIONS.md'),
  ]);
  if (existing && readFileSync(output).equals(expected)) return 0;
  if (args[0] !== '--write')
    throw new Error('Guide out of date. Run node bin/sync-llms.mjs --write');

  const dir = mkdtempSync(join(root, '.guide-'));
  try {
    const temp = join(dir, 'llms-full.txt');
    writeFileSync(temp, expected, { flag: 'wx', mode: existing ? existing.mode & 0o777 : 0o666 });
    if (existing) chmodSync(temp, existing.mode & 0o777);
    renameSync(temp, output);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  return 0;
}

try {
  process.exitCode = sync(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

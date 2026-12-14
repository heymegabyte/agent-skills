#!/usr/bin/env node
// Rebuild only the derived guide. Run from any directory with --write.
import { lstatSync, readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const file = name => new URL('../' + name, import.meta.url);
const read = name => readFileSync(file(name), 'utf8');

function sync() {
  if (args.length > 1 || !['--write', '--check'].includes(args[0] ?? '--check')) {
    console.error('Usage: node bin/sync-llms.mjs [--check | --write]');
    return 2;
  }

  const output = file('llms-full.txt');
  const existing = lstatSync(output, { throwIfNoEntry: false });
  if (existing && !existing.isFile()) {
    console.error('Expected a regular file at llms-full.txt');
    return 1;
  }
  const expected = read('llms.txt') + '\n## Full Conventions\n\n' + read('CONVENTIONS.md');
  if (existing && read('llms-full.txt') === expected) return 0;
  if (args[0] !== '--write') {
    console.error('Guide out of date. Run node bin/sync-llms.mjs --write');
    return 1;
  }
  writeFileSync(output, expected);
  return 0;
}

process.exitCode = sync();

#!/usr/bin/env node
// Node 24 and PyYAML 6. Check mode reads local workflow data without invoking gh.
import { execFileSync } from 'node:child_process';
import { lstatSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const files = args.filter((a) => !a.startsWith('-'));
const check = args.includes('--check');
const bump = args.includes('--bump');
const dry = args.includes('--dry-run');
if (
  !files.length ||
  args.some((a) => a.startsWith('-') && !['--check', '--dry-run', '--bump'].includes(a)) ||
  (check && (bump || dry))
) {
  console.error('Usage: sha-pin-actions.mjs [--check | --bump] [--dry-run] <workflow> ...');
  process.exit(1);
}
const parser = fileURLToPath(new URL('./workflow-uses.py', import.meta.url));
const cache = new Map();
const full = /^[a-f0-9]{40}$/i;
function resolve(repo, ref) {
  const key = repo + '@' + ref;
  if (!cache.has(key)) {
    const sha = execFileSync(
      'gh',
      ['api', 'repos/' + repo + '/commits/' + encodeURIComponent(ref), '--jq', '.sha'],
      { encoding: 'utf8', stdio: 'pipe', timeout: 30000 },
    ).trim();
    if (!full.test(sha)) throw Error();
    cache.set(key, sha);
  }
  return cache.get(key);
}

function inspect(file) {
  if (!lstatSync(file).isFile()) throw Error();
  const source = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(
    readFileSync(file),
  );
  const spans = JSON.parse(
    execFileSync('python3', ['-I', parser], {
      input: source,
      encoding: 'utf8',
      stdio: 'pipe',
      timeout: 20000,
    }),
  );
  // PyYAML indexes Unicode code points. Preserve quoted scalars, comments and CRLF.
  const chars = Array.from(source);
  const edits = [];
  let failed = false;
  for (const [value, start, end, line] of spans) {
    if (value.startsWith('./') && !value.split('/').includes('..')) continue;
    if (/^docker:\/\/[^@\s]+@sha256:[a-f0-9]{64}$/.test(value)) continue;
    const match = value.match(/^([\w.-]+\/[\w.-]+)((?:\/[\w.-]+)*)@([^\s@]+)$/);
    if (
      !match ||
      value
        .split('@')[0]
        .split('/')
        .some((p) => p === '.' || p === '..')
    )
      throw Error();
    const [, repo, subpath, ref] = match;
    const pinned = full.test(ref);
    if (check) {
      if (!pinned) {
        console.error(file + ':' + line + ': mutable action reference');
        failed = true;
      }
      continue;
    }
    if (pinned && !bump) continue;
    const trailing = chars
      .slice(end)
      .join('')
      .split(/[\r\n]/, 1)[0];
    const tag = pinned
      ? trailing.match(/^\s*#\s*(v\d+(?:\.\d+)*(?:[-+][\w.-]+)?)(?:\s|$)/)?.[1]
      : ref;
    if (!tag) continue;
    const raw = chars.slice(start, end).join('');
    const quote = raw[0] === '"' || raw[0] === "'" ? raw[0] : '';
    if (raw !== quote + value + quote || !/^v\d+(?:\.\d+)*(?:[-+][\w.-]+)?$/.test(tag))
      throw Error();
    const sha = resolve(repo, tag);
    if (sha === ref) continue;
    const comment = pinned || !/^\s*(?:#.*)?$/.test(trailing) ? '' : ' # ' + tag;
    edits.push({ start, end, text: quote + repo + subpath + '@' + sha + quote + comment });
    console.error(file + ':' + line + (dry ? ' would pin ' : ' pin ') + repo + '@' + sha);
  }
  if (failed) throw Error();
  if (!edits.length || dry) return;
  for (const { start, end, text } of edits.sort((a, b) => b.start - a.start))
    chars.splice(start, end - start, text);
  if (readFileSync(file, 'utf8') !== source) throw Error();
  writeFileSync(file, chars.join(''));
}
for (const file of files) {
  try {
    inspect(file);
  } catch {
    console.error(file + ': workflow validation or resolution failed');
    process.exitCode = 1;
  }
}

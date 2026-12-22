#!/usr/bin/env node
/** Read-only committed tree comparison. Run at the root of the audited checkout. */
import { spawnSync } from 'node:child_process';

function git(...args) {
  const result = spawnSync(
    'git',
    ['--no-replace-objects', '-c', 'core.warnAmbiguousRefs=true', ...args],
    {
      env: {
        ...process.env,
        GIT_OPTIONAL_LOCKS: '0',
        GIT_NO_LAZY_FETCH: '1',
        GIT_TERMINAL_PROMPT: '0',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 30000,
      killSignal: 'SIGKILL',
      maxBuffer: 32 * 1024 * 1024,
    },
  );
  if (result.error) throw result.error;
  if (result.status !== 0 || result.stderr.length)
    throw new Error(
      args[0] + ' failed or warned. Verify repository, history and unambiguous commit references.',
    );
  return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(result.stdout);
}

function commit(ref) {
  const id = git('rev-parse', '--verify', '--end-of-options', ref + '^{commit}').trim();
  if (!/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(id)) throw new Error('expected one commit');
  return id;
}

function records(start, end, format) {
  const raw = git(
    'diff',
    '--no-renames',
    '--no-ext-diff',
    '--no-textconv',
    '--ignore-submodules=none',
    '--no-color',
    format,
    '-z',
    start,
    end,
    '--',
  );
  const parts = raw.split('\0');
  if (parts.pop() !== '') throw new Error('incomplete Git record');
  return parts;
}

function collect(start, end) {
  const stats = new Map();
  for (const line of records(start, end, '--numstat')) {
    const match = /^(\d+|-)\t(\d+|-)\t([\s\S]+)$/.exec(line);
    if (!match || stats.has(match[3]) || (match[1] === '-') !== (match[2] === '-'))
      throw new Error('invalid line statistics');
    stats.set(match[3], match.slice(1, 3));
  }
  const totals = {
    paths: 0,
    added: 0,
    modified: 0,
    deleted: 0,
    typeChanged: 0,
    binary: 0,
    gitlinks: 0,
    insertions: 0,
    deletions: 0,
  };
  const paths = [];
  const raw = records(start, end, '--raw');
  for (let i = 0; i < raw.length; i += 2) {
    const path = raw[i + 1];
    const match = /^:(\d{6}) (\d{6}) [a-f0-9]+ [a-f0-9]+ ([AMDT])$/.exec(raw[i]);
    if (!match || !stats.has(path)) throw new Error('inconsistent Git path records');
    const [, before, after, status] = match;
    const [added, removed] = stats.get(path);
    stats.delete(path);
    const kind =
      before === '160000' || after === '160000' ? 'gitlink' : added === '-' ? 'binary' : 'text';
    const insertions = kind === 'text' ? Number(added) : null;
    const deletions = kind === 'text' ? Number(removed) : null;
    totals.paths++;
    totals[{ A: 'added', M: 'modified', D: 'deleted', T: 'typeChanged' }[status]]++;
    if (kind === 'gitlink') totals.gitlinks++;
    if (kind === 'binary') totals.binary++;
    totals.insertions += insertions ?? 0;
    totals.deletions += deletions ?? 0;
    paths.push({ path, status, kind, insertions, deletions });
  }
  if (stats.size || !Object.values(totals).every(Number.isSafeInteger))
    throw new Error('incomplete or unsafe totals');
  return { start, end, totals, paths };
}

try {
  const [argument, ...extra] = process.argv.slice(2);
  if (extra.length || !/^--since=[^\s-]\S*$/.test(argument ?? ''))
    throw new Error('usage: node bin/arc-evidence.mjs --since=<commit>');
  if (
    git('rev-parse', '--show-prefix') !== '\n' ||
    git('rev-parse', '--is-inside-work-tree').trim() !== 'true'
  )
    throw new Error('run at the checkout root');
  const end = commit('HEAD');
  const start = commit(argument.slice('--since='.length));
  git('merge-base', '--is-ancestor', start, end);
  const report = collect(start, end);
  if (commit('HEAD') !== end) throw new Error('HEAD changed during collection');
  console.log(JSON.stringify(report, null, 2));
} catch (error) {
  console.error('arc evidence:', error.message);
  process.exitCode = 1;
}

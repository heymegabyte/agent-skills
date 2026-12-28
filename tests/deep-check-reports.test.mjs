import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import test from 'node:test';

const script = join(import.meta.dirname, '../bin/deep-check-knip-jscpd.sh');
const fake = `#!/usr/bin/env node
const fs = require('node:fs');
const args = process.argv.slice(2);
fs.appendFileSync(process.env.LOG, JSON.stringify(args)+'\\n');
console.log('::error::private-marker');
if (args[1].startsWith('knip@')) {
  if (!args.includes('--no-exit-code')) process.exit(1);
  process.exit(Number(process.env[args.includes('--strict')?'STRICT':'NORMAL'] || 0));
}
const out = args[args.indexOf('--output')+1];
fs.mkdirSync(out, {recursive:true});
const file = out + '/jscpd-report.json';
const report = {statistics:{total:{sources:2,clones:1}},duplicates:[{}]};
switch (process.env.REPORT) {
case 'missing': process.exit(0);
case 'link': fs.symlinkSync(process.env.LOG,file);process.exit(0);
case 'empty': report.statistics.total.sources=0;break;
case 'wrong': report.statistics.total.clones=3;break;
}
fs.writeFileSync(file,process.env.REPORT==='bad'?'not JSON':JSON.stringify(report));
process.exit(Number(process.env.DUP || 0));
`;

function fixture(t) {
  const cwd = realpathSync(mkdtempSync(join(tmpdir(), 'deep check ')));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const repo = join(cwd, 'target repo');
  mkdirSync(repo);
  const log = join(cwd, 'calls');
  writeFileSync(join(cwd, 'npx'), fake, { mode: 0o755 });
  function run(args = [], env = {}) {
    return spawnSync('bash', [script, '--repo', 'target repo', ...args], {
      cwd,
      encoding: 'utf8',
      timeout: 10000,
      env: { PATH: [cwd, process.env.PATH].join(delimiter), HOME: cwd, LOG: log, ...env },
    });
  }
  const calls = () =>
    readFileSync(log, 'utf8')
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line));
  return { cwd, repo, log, run, calls };
}
function reports(result) {
  const path = result.stdout.match(/^reports: (.+)$/m)?.[1];
  assert.ok(path, result.stderr);
  return path;
}

test('invalid plans fail before side effects and dry runs need no scanner', (t) => {
  const { repo, run, log } = fixture(t);
  for (const [args, env] of [
    [['--mode', 'wrong'], {}],
    [[], { KNIP_VERSION: 'latest' }],
    [[], { JSCPD_MIN_TOKENS: '0' }],
    [[], { JSCPD_VERSION: 'file:local' }],
  ]) {
    assert.equal(run([...args, '--dry-run'], env).status, 2);
  }
  assert.equal(run(['--dry-run']).status, 0);
  assert.equal(existsSync(log), false);
  assert.equal(existsSync(join(repo, '.deep-check')), false);
});

test('Knip findings stay advisory and execution failures propagate across both modes', (t) => {
  const { run, calls } = fixture(t);
  const result = run(['--out', 'evidence dir'], { NORMAL: '2', STRICT: '3', DUP: '4' });
  assert.equal(result.status, 2);
  assert.equal(calls().length, 3);
  assert.ok(
    calls()
      .slice(0, 2)
      .every((args) => args.includes('--no-exit-code')),
  );
  assert.ok(calls()[1].includes('--production'));
  assert.doesNotMatch(result.stdout + result.stderr, /private-marker/);
  assert.equal(run(['--mode', 'knip'], { STRICT: '7' }).status, 7);
  assert.equal(run(['--mode', 'knip']).status, 0);
});

test('reports use the caller directory and stale or invalid data never counts', (t) => {
  const { cwd, run } = fixture(t);
  const args = ['--mode', 'jscpd', '--out', 'evidence dir'];
  const good = run(args);
  assert.equal(good.status, 0, good.stderr);
  const dir = reports(good);
  assert.ok(dir.startsWith(join(cwd, 'evidence dir') + '/'));
  assert.equal(statSync(dir).mode & 0o077, 0);
  assert.ok(existsSync(join(dir, 'jscpd/jscpd-report.json')));
  for (const REPORT of ['missing', 'bad', 'empty', 'wrong', 'link']) {
    const result = run(args, { REPORT });
    assert.notEqual(result.status, 0, REPORT);
    assert.notEqual(reports(result), dir);
  }
  assert.equal(run(args, { DUP: '5' }).status, 5);
});

test('honor the configured jscpd exclusions in every supported location', (t) => {
  const { repo, run, calls } = fixture(t);
  const args = ['--mode', 'jscpd'];
  assert.equal(run(args).status, 0);
  assert.ok(calls()[0].includes('--ignore'));
  mkdirSync(join(repo, '.config'));
  for (const name of ['package.json', '.config/jscpd.json', '.jscpd.json', '.jscpd.jsonc']) {
    const file = join(repo, name);
    writeFileSync(file, name === 'package.json' ? '{"jscpd":{"ignore":["other.js"]}}' : '{}');
    assert.equal(run(args).status, 0);
    const last = calls().at(-1);
    assert.ok(!last.includes('--ignore'), name);
    if (name.endsWith('jsonc')) assert.ok(last.includes('--config'));
    rmSync(file);
  }
});

test('do not rescan earlier reports or overwrite a configured exclusion', (t) => {
  const { repo, run, calls } = fixture(t);
  const baseline = { ignore: ['custom/**'], minLines: 8 };
  const file = join(repo, '.jscpd.json');
  writeFileSync(file, JSON.stringify(baseline));
  const result = run(['--mode', 'jscpd']);
  assert.equal(result.status, 0);
  const args = calls()[0];
  assert.ok(args.includes('--config'));
  const merged = JSON.parse(readFileSync(args[args.indexOf('--config') + 1], 'utf8'));
  assert.equal(merged.minLines, 8);
  assert.ok(merged.ignore.includes('custom/**'));
  assert.ok(merged.ignore.includes('**/.deep-check/**'));
  assert.deepEqual(JSON.parse(readFileSync(file)), baseline);
});

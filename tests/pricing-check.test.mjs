import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  appendFileSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'price check '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const dir of ['bin/lib', 'rules', '01-os', 'agents', 'scripts', 'commands']) {
    mkdirSync(join(root, dir), { recursive: true });
  }
  for (const file of ['bin/check-pricing.sh', 'bin/lib/emit-json.sh']) {
    copyFileSync(new URL('../' + file, import.meta.url), join(root, file));
  }
  // Freeze the shared clock in the fixture so UTC midnight cannot move the boundary.
  appendFileSync(
    join(root, 'bin/lib/emit-json.sh'),
    '\nemit_iso_ts() { printf 2026-04-01T00:00:00Z; }\n',
  );
  const write = (name, body) => writeFileSync(join(root, name), body);
  for (const file of [
    'README.md',
    'CONVENTIONS.md',
    'SKILL_PROFILES.md',
    'rules/a.md',
    '01-os/SKILL.md',
    'scripts/a.sh',
    'commands/a.md',
    'agents/a.md',
  ])
    write(file, '# Fixture\n');
  const run = (...args) =>
    spawnSync('/bin/bash', [join(root, 'bin/check-pricing.sh'), ...args], {
      cwd: tmpdir(),
      encoding: 'utf8',
      timeout: 10000,
      env: { ...process.env, TZ: 'Pacific/Kiritimati', CDPATH: tmpdir() },
    });
  const report = (status, ...args) => {
    const result = run('--json', ...args);
    assert.equal(result.status, status, result.stderr + result.stdout);
    const data = JSON.parse(result.stdout);
    assert.equal(data.summary.exit, status);
    return data;
  };
  return { root, write, run, report };
}

const dateAgo = (days) =>
  new Date(Date.UTC(2026, 3, 1) - days * 86400000).toISOString().slice(0, 10);

test('honor both age arguments, decimal thresholds and the inclusive UTC boundary', (t) => {
  const { write, report, run } = fixture(t);
  write('README.md', '$1/MTok Verified ' + dateAgo(8));
  assert.equal(report(1, '--max-age-days', '7').summary.max_age_days, 7);
  assert.equal(report(0, '--max-age-days=08').refs[0].age_days, 8);
  for (const args of [
    ['--age'],
    ['--max-age-days'],
    ['--max-age-days='],
    ['--max-age-days', '-2'],
    ['--max-age-days=3.5'],
    ['--max-age-days=2+2'],
    ['--max-age-days=1', '--max-age-days=2'],
  ]) {
    const result = run('--json', ...args);
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
  }
});

test('prefer closer annotations and reject future, impossible and tied dates', (t) => {
  const { write, report } = fixture(t);
  const recent = 'VERIFIED ' + dateAgo(0);
  write('rules/a.md', recent + '\n$1/MTok verified 2025-02-29');
  write('scripts/a.sh', '$2/GB-month verified ' + dateAgo(-2));
  write('agents/a.md', recent + '\n$3/M CPU-ms\nVerified 2000-01-01');
  write('01-os/SKILL.md', 'Verified 2000-01-01\n$4/M rows-written ' + recent);
  const { summary, refs } = report(1);
  assert.equal(summary.stale, 3);
  assert.equal(summary.current, 1);
  assert.equal(refs.find((row) => row.location.startsWith('01-os/')).status, 'current');
  assert.equal(refs.filter((row) => row.age_days === -1).length, 2);
});

test('preserve quoted paths, line numbers, unit boundaries and advisory amounts', (t) => {
  const { write, report, run } = fixture(t);
  const file = 'rules/more:"prices".md';
  write(
    file,
    '$8/MTokensFake\r\n$2/M requestsFake\r\n$1/M reads "q"\t☕\r\n\n\n\nVerified ' + dateAgo(0),
  );
  write('commands/a.md', '$12.50/month\n2.4% + 30¢\nexample $12/mo\n~$2/mo\npreset $20/mo');
  write('CONVENTIONS.md', '$30/mo Verified 2024-02-29\n$40/mo Verified 2025-02-29');
  const { summary, refs } = report(0);
  assert.equal(summary.unannotated, 1);
  assert.equal(refs[0].location, file + ':3');
  assert.equal(refs[0].content, '$1/M reads "q"\t☕');
  assert.equal(summary.fee_tier_advisory, 4);
  assert.equal(summary.fee_tier_dated, 1);
  assert.equal(run().stdout, '');
  assert.match(run().stderr, /unannotated/);
});

test('incomplete or corrupt coverage cannot produce a clean report', (t) => {
  const { root, run, write } = fixture(t);
  write('README.md', Buffer.from([255]));
  const reject = () => {
    const result = run('--json');
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
  };
  reject();
  write('README.md', 'Ok');
  symlinkSync('../README.md', join(root, 'rules/link.md'));
  reject();
  rmSync(join(root, 'rules/link.md'));
  rmSync(join(root, 'README.md'));
  reject();
  write('README.md', 'Ok');
  rmSync(join(root, 'scripts/a.sh'));
  reject();
});

test('clean inventories support empty results, exact window edge and canonical aliases', (t) => {
  const { root, report, write } = fixture(t);
  assert.equal(report(0).summary.total, 0);
  symlinkSync('a.md', join(root, 'agents/alias.md'));
  write('agents/a.md', 'Verified ' + dateAgo(0) + '\n\n\n$1/M extra requests');
  write('rules/a.md', '$8/M rows-read unverified ' + dateAgo(0));
  const { summary } = report(0);
  assert.equal(summary.current, 1);
  assert.equal(summary.unannotated, 1);
  assert.equal(summary.total, 2);
});

test('reject malformed agent aliases and embedded binary data', (t) => {
  const { root, run, write } = fixture(t);
  const alias = join(root, 'agents/alias.md');
  for (const target of ['a-missing.md', '../README.md']) {
    symlinkSync(target, alias);
    assert.equal(run().status, 2);
    rmSync(alias);
  }
  write('scripts/a.sh', 'some\0text');
  assert.equal(run().status, 2);
});

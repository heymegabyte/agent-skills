import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const root = join(import.meta.dirname, '..');
const read = path => readFileSync(join(root, path), 'utf8');
const now = Date.parse('2026-03-01T06:00:00Z');
const stamp = '2026-03-01T00:00:00Z';
const marker = time => 'RETROSPECTIVE_DONE session=example turn=4 timestamp=' + time;
const load = async () => (await import('../bin/retrospective-reminder.mjs')).reminder;

test('the ledger template cannot masquerade as a recorded review', () => {
  const template = read('LEDGER.md').split(/^## [0-9]/m)[0];
  assert.doesNotMatch(template, /RETROSPECTIVE_DONE/);
  assert.match(template, /retrospective-policy\.md/);
});

test('newest timestamp wins independently of order and the six-hour boundary is inclusive', async () => {
  const reminder = await load();
  const stale = marker('2026-02-28T23:59:59Z');
  for (const line of [marker(stamp), '- ' + marker(stamp), '- **Retrospective marker:** ' + marker(stamp)]) {
    for (const text of [[line, stale], [stale, line]]) {
      assert.equal(reminder(text.join('\r\n'), now), '');
      assert.match(reminder(text.join('\n'), now + 1), /six hours/);
    }
  }
  assert.equal(reminder('RETROSPECTIVE_DONE timestamp=' + stamp, now), '');
});

test('ignore fenced, quoted, invalid, duplicate, future and placeholder evidence', async () => {
  const reminder = await load();
  for (const text of [
    '~~~~md\n' + marker(stamp) + '\n~~~\n' + marker(stamp),
    '```text\n' + marker(stamp) + '\n```',
    '> ' + marker(stamp), '    ' + marker(stamp), 'example ' + marker(stamp),
    marker('2026-02-29T06:00:00Z'), marker('2026-03-01T06:00:01Z'),
    marker('2026-03-01T05:00:00'), marker(stamp) + ' timestamp=' + stamp,
    marker(stamp).replace('example', '<id>'), marker(stamp) + ' extra',
  ]) assert.match(reminder(text, now), /No valid/, text);
});

test('the advisory stays read-only and never echoes ledger contents or paths', t => {
  const dir = mkdtempSync(join(tmpdir(), 'private-reminder-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'private.txt');
  const input = 'private-information\n' + marker('2001-01-01T00:00:00Z');
  writeFileSync(path, input);
  symlinkSync(path, join(dir, 'link'));
  for (const file of [path, dir, join(dir, 'link'), join(dir, 'missing')]) {
    const result = spawnSync(process.execPath, ['bin/retrospective-reminder.mjs', file], { cwd: root, encoding: 'utf8' });
    assert.equal(result.status, 0);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, file === path ? /six hours/ : /unavailable/);
    assert.doesNotMatch(result.stderr, /private/);
  }
  assert.equal(readFileSync(path, 'utf8'), input);
  writeFileSync(path, 'x'.repeat(2 * 1024 * 1024 + 1));
  assert.match(spawnSync(process.execPath, ['bin/retrospective-reminder.mjs', path],
    { cwd: root, encoding: 'utf8' }).stderr, /unavailable/);
});

test('portable skill starter has a usable name, no assumed grants and concrete checks', () => {
  const source = read('template/SKILL.md.example');
  const header = JSON.parse(execFileSync('python3', ['-c',
    'import json,sys,yaml;print(json.dumps(yaml.safe_load(sys.stdin.read())))'],
  { input: source.split('---\n')[1], encoding: 'utf8' }));
  assert.equal(header.name, 'review-links');
  assert.match(header.description, /Markdown/);
  for (const key of ['license', 'allowed-tools']) assert.ok(!Object.hasOwn(header, key));
  assert.ok(Object.values(header.metadata).every(value => typeof value === 'string'));
  assert.match(source, /guide\.md:17/);
  assert.match(source, /missing input/i);
  assert.match(source, /verification/i);
});

test('routing references resolve in source and distinguish checkout guidance', () => {
  const matrix = read('routing-matrix.md');
  const prefix = 'https://github.com/heymegabyte/agent-skills/blob/main/';
  const paths = new Set();
  for (const [, target] of matrix.matchAll(/\]\(([^)]+)\)/g)) {
    if (target.startsWith('https:') && !target.startsWith(prefix)) continue;
    const file = target.replace(prefix, '');
    assert.ok(read(file).trim(), file);
    if (target.startsWith(prefix)) paths.add(file);
  }
  for (const file of ['archives/README.md', 'LEDGER.md', 'template/SKILL.md.example']) {
    assert.ok(paths.has(file), file);
  }
});

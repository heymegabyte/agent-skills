import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import test from 'node:test';

const source = file => new URL('../' + file, import.meta.url);
const envelope = (exit, extra = {}) => JSON.stringify({
  meta: { repo: '/example', generated_at: '2026-05-12T01:02:03Z', git_sha: '0123456' },
  refs: [], drift: [], ...extra, summary: { exit },
}, null, 2);

function run(t, reports = [], args = ['--json'], hard = false) {
  const root = mkdtempSync(join(tmpdir(), 'lint report '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const dir of ['bin/lib', 'commands', 'scratch', '.github/workflows']) mkdirSync(join(root, dir), { recursive: true });
  for (const file of ['bin/lint-all.sh', 'bin/lib/emit-json.sh', 'bin/lib/lint_report.py']) cpSync(source(file), join(root, file));
  for (const path of ['one.yml', 'two words.yaml']) writeFileSync(join(root, '.github/workflows', path), '');
  const tool = (name, code) => writeFileSync(join(root, 'commands', name), '#!/bin/sh\n' + code + '\n', { mode: 0o755 });
  for (const name of ['node', 'npx', 'shellcheck', 'shfmt', 'actionlint', 'yamllint']) {
    tool(name, 'printf "%s|%s\\n" "' + name + '" "$*" >> "$LOG"');
  }
  tool('bash', `case "$1" in
    */check-pricing.sh|*/check-skill-required-fields.sh|*/check-skill-pack-claim.sh|*/check-semgrep-rules.sh)
      printf "advisory\\n" >> "$LOG"
      exec /bin/bash "$@" ;;
    scripts/validate-skills.sh)
      if [ "$HARD" = 1 ]; then printf '%s' 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa☃'; exit 1; fi ;;
    esac`);
  ['pricing', 'skill-required-fields', 'skill-pack-claim', 'semgrep-rules'].forEach((name, i) => {
    const [output, status] = reports[i] ?? [envelope(0), 0];
    writeFileSync(join(root, 'bin/check-' + name + '.sh'), "printf '%s' '" + output + "'\nexit " + status);
  });
  const log = join(root, 'calls');
  const result = spawnSync('/bin/bash', ['bin/lint-all.sh', ...args], {
    cwd: root, env: { PATH: join(root, 'commands') + ':' + process.env.PATH, LOG: log,
      TMPDIR: join(root, 'scratch'), HOME: root, HARD: String(Number(hard)) },
  });
  assert.ifError(result.error);
  assert.deepEqual(readdirSync(join(root, 'scratch')), []);
  return { status: result.status, stdout: new TextDecoder('utf-8', { fatal: true }).decode(result.stdout),
    stderr: result.stderr.toString(), calls: readFileSync(log, 'utf8').split('\n') };
}

test('lint reads real summary values and discovers both workflow extensions', t => {
  const drift = envelope(1, { nested: { exit: 0 } }).replace('"exit": 0', '"exit":0');
  const result = run(t, [[drift, 1], [envelope(1), 1]]);
  assert.equal(result.status, 0);
  const report = JSON.parse(result.stdout);
  assert.deepEqual(report.info.map(x => x.status), ['drift', 'drift', 'clean', 'clean']);
  assert.equal(report.summary.info_drift, 2);
  assert.ok(result.stdout.includes(drift));
  assert.equal(report.gates.length, 27);
  assert.equal(report.summary.pass, 27);
  for (const tool of ['node|scripts/sha-pin-actions', 'actionlint|', 'yamllint|']) {
    const line = result.calls.find(s => s.startsWith(tool));
    for (const path of ['one.yml', 'two words.yaml']) assert.equal(line.split('.github/workflows/' + path).length, 2);
  }
});

test('missing, malformed and contradictory evidence never looks clean', t => {
  for (const cases of [
    [[envelope(0, { refs: null }), 0], [envelope(0, { drift: [0] }), 0], ['{}', 0]],
    [['bad', 1], ['', 0], [envelope(0), 1]],
    [[envelope(false), 0], [envelope(1), 0], ['{"summary":{"exit":0}}', 0]],
    [[envelope(0, { v: 0 }).replace('"v": 0', '"v": NaN'), 0],
      [envelope(0).replace('"exit": 0', '"exit":1,"exit":0'), 0], [envelope(2), 2]],
  ]) {
    const result = run(t, [...cases, [envelope(0), 1]]);
    assert.equal(result.status, 0);
    const report = JSON.parse(result.stdout);
    assert.equal(report.summary.info_drift, 4);
    assert.ok(report.info.every(x => x.status === 'fail'));
    assert.equal(report.info[0].payload, null);
  }
});

test('quiet mode reports advisory errors and executes each check once', t => {
  const result = run(t, [['not-json', 0]], ['--quiet']);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /pricing.*fail/);
  assert.doesNotMatch(result.stderr, /sections clean/);
  assert.equal(result.calls.filter(x => x === 'advisory').length, 4);
});

test('gate failure keeps UTF-8 and machine exit intact', t => {
  const result = run(t, [], ['--quiet', '--json'], true);
  const report = JSON.parse(result.stdout);
  assert.equal(result.status, 1);
  assert.equal(report.summary.exit, 1);
  assert.equal(report.summary.fail, 1);
  assert.equal(report.summary.info_drift, 0);
});

test('unknown switches fail before executing checks', t => {
  const result = spawnSync('/bin/bash', [fileURLToPath(source('bin/lint-all.sh')), '--invalid'], {
    env: { PATH: '/usr/bin:/bin' }, encoding: 'utf8', timeout: 2000,
  });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /--invalid/);
});

test('documented reports parse and balance their totals', () => {
  const guide = readFileSync(source('reference/uniform-json-output.md'), 'utf8');
  const examples = [...guide.matchAll(/```json\n([\s\S]+?)\n```/g)].map(m => JSON.parse(m[1]));
  assert.equal(examples.length, 3);
  const [checks, recap, lint] = examples;
  assert.equal(checks.summary.pass, checks.checks.filter(c => c.status === 'pass').length);
  assert.equal(recap.total, recap.entries.length);
  assert.equal(lint.summary.info_drift, lint.info.filter(c => c.status !== 'clean').length);
  assert.equal(lint.summary.pass, lint.gates.length);
});

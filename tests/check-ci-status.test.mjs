import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../bin/check-ci-status.sh', import.meta.url));
const sha = 'a'.repeat(40);
const green = { headSha: sha, databaseId: 37, status: 'completed', conclusion: 'success', name: 'Build "main"' };
const pending = { ...green, status: 'queued', conclusion: '' };

function check(t, { runs = [green], view = green, wait = false, missing = false, error = 0, flags = ['--json'] } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'ci-status-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const name of ['date', 'dirname', 'python3', 'seq']) {
    const executable = spawnSync('which', [name], { encoding: 'utf8' }).stdout.trim();
    if (executable) symlinkSync(executable, join(dir, name));
  }
  function stub(name, body) {
    writeFileSync(join(dir, name), '#!/bin/bash\n' + body, { mode: 0o755 });
  }
  stub('git', 'printf "%s\\n" "$SHA"');
  stub('sleep', 'exit 0');
  writeFileSync(join(dir, 'sitecustomize.py'), `import time
clock = [0]
time.monotonic = lambda: clock[0]
def advance(seconds):
    clock[0] += seconds
time.sleep = advance
`);
  const log = join(dir, 'calls');
  writeFileSync(log, '');
  if (!missing) stub('gh', `printf '%s\\n' "$*" >> "$LOG"
if [[ "$2" == view ]]; then printf '%s' "$VIEW"; else printf '%s' "$RUNS"; fi
exit "$ERROR"`);
  const result = spawnSync('/bin/bash', [script, ...flags, ...(wait ? ['--wait'] : [])], {
    encoding: 'utf8', timeout: 5000,
    env: { PATH: dir, PYTHONPATH: dir, SHA: sha, LOG: log, ERROR: String(error),
      RUNS: JSON.stringify(runs), VIEW: JSON.stringify(view) },
  });
  assert.ifError(result.error);
  const calls = readFileSync(log, 'utf8').trim().split('\n').filter(Boolean);
  if (!flags.includes('--json')) return { ...result, calls };
  const { meta, ci } = JSON.parse(result.stdout);
  assert.equal(ci.exit, result.status);
  assert.ok(meta.generated_at);
  return { ...result, calls, ci };
}

test('only the latest HEAD run is selected and its ID is pinned across polls', t => {
  const result = check(t, { runs: [pending], wait: true });
  assert.equal(result.status, 0);
  assert.equal(result.ci.name, green.name);
  assert.equal(result.ci.conclusion, 'success');
  assert.ok(result.calls[0].includes('--commit ' + sha));
  assert.match(result.calls[1], /^run view 37 /);
  assert.equal(result.calls.length, 2);
});

test('unrelated or inconsistent evidence and CLI errors cannot certify a commit', t => {
  for (const options of [
    { runs: [{ ...green, headSha: 'b'.repeat(40) }] },
    { runs: [{ ...green, conclusion: null }] },
    { runs: [{ ...green, name: ['a'] }] },
    { runs: [{ ...green, name: '' }] },
    { runs: [{ ...green, name: ' \x1b\n' }] },
    { runs: [{ ...green, conclusion: 'skipped' }] },
    { runs: [{ ...pending, conclusion: 'success' }] },
    { runs: [pending], view: { ...green, databaseId: 38 }, wait: true },
    { error: 4, wait: true }, { runs: [] }, { runs: [null] },
    { runs: [{ ...green, conclusion: 'cancelled' }] },
  ]) assert.equal(check(t, options).status, 1, JSON.stringify(options));
});

test('pending is informational only without --wait and a deadline is final', t => {
  assert.equal(check(t, { runs: [pending] }).status, 0);
  const result = check(t, { runs: [pending], view: pending, wait: true });
  assert.equal(result.status, 1);
  assert.equal(result.ci.conclusion, 'timeout');
  assert.ok(result.calls.length <= 31);
});

test('missing gh returns a JSON skip and invalid flags fail before invoking gh', t => {
  const result = check(t, { missing: true });
  assert.equal(result.status, 0);
  assert.equal(result.ci.conclusion, 'skipped');
  const invalid = check(t, { flags: ['--wiat'] });
  assert.equal(invalid.status, 2);
  assert.deepEqual(invalid.calls, []);
});

test('human output stays on stderr and strips terminal escapes', t => {
  const result = check(t, { runs: [{ ...green, name: 'x\x1b[31m' }], flags: [] });
  assert.equal(result.status, 0);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /CI green/);
  assert.doesNotMatch(result.stderr, /\x1b/);
});

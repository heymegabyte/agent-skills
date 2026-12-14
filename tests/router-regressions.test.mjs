import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const suite = fileURLToPath(new URL('../bin/__tests__/skill_router_test.py', import.meta.url));

test('offline Python router regressions ignore ambient settings and leave no caller state', t => {
  const home = mkdtempSync(join(tmpdir(), 'router regression '));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const run = spawnSync('python3', ['-B', suite], {
    cwd: home,
    encoding: 'utf8',
    timeout: 90000,
    env: {
      PATH: process.env.PATH,
      HOME: home,
      PYTHONUTF8: '1',
      PYTHONUSERBASE: execFileSync('python3', ['-c', 'import site; print(site.getuserbase())'], {
        encoding: 'utf8', timeout: 10000,
      }).trim(),
      AGENT_SKILLS_ROOT: join(home, 'unrelated catalog'),
      AGENT_SKILLS_STATE_ROOT: join(home, 'state'),
      AGENT_SKILLS_TELEMETRY_PATH: join(home, 'caller.jsonl'),
      EMDASH_ROUTER_BUDGET: '1',
      CLOUDFLARE_ACCOUNT_ID: 'unrelated-account',
    },
  });
  assert.ifError(run.error);
  assert.equal(run.status, 0, run.stderr + run.stdout);
  const declared = readFileSync(suite, 'utf8').match(/^    def test_\w+\(/gm) ?? [];
  assert.ok(declared.length > 0);
  assert.match(run.stderr, new RegExp('^Ran ' + declared.length + ' tests? in ', 'm'));
  assert.match(run.stderr, /^OK$/m);
  assert.deepEqual(readdirSync(home), []);
});

import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  readdirSync,
  readFileSync,
  writeFileSync,
  mkdtempSync,
  mkdirSync,
  rmSync,
  realpathSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const dir = new URL('../.github/workflows/', import.meta.url);
function parse(input) {
  const parser = `
import json,sys,yaml
class Unique(yaml.BaseLoader):
    def construct_mapping(self,node,deep=False):
        result = super().construct_mapping(node,deep)
        if len(result) != len(node.value):
            raise ValueError("duplicate workflow key")
        return result
print(json.dumps(yaml.load(sys.stdin, Loader=Unique)))
`;
  return JSON.parse(
    execFileSync('python3', ['-c', parser], { input, encoding: 'utf8', stdio: 'pipe' }),
  );
}
const files = Object.fromEntries(
  readdirSync(dir)
    .filter((name) => /\.ya?ml$/.test(name))
    .map((name) => [name, parse(readFileSync(new URL(name, dir), 'utf8'))]),
);
function check(name, w) {
  assert.deepEqual(w.permissions, { contents: 'read' });
  if (name === 'litellm-skills.yml') {
    assert.deepEqual(w.on, { push: { branches: ['main'] } });
    assert.deepEqual(Object.keys(w.jobs), ['publish']);
    assert.equal(w.jobs.publish.environment, 'litellm-skills');
    assert.equal(w.jobs.publish['runs-on'], 'ubuntu-24.04');
    assert.equal(
      w.jobs.publish.if,
      "github.repository == 'heymegabyte/agent-skills' && github.ref == 'refs/heads/main'",
    );
  } else if (name === 'run-the-loop.yml') {
    assert.deepEqual(Object.keys(w.on), ['workflow_call']);
    assert.deepEqual(Object.keys(w.jobs), ['loop']);
    assert.equal(w.jobs.loop.if, "github.event_name == 'workflow_dispatch'");
    assert.deepEqual(Object.keys(w.on.workflow_call.inputs).sort(), [
      'codex-context-canary',
      'objective',
      'project',
      'readiness-only',
      'runner-labels',
      'runtime',
      'shared-revision',
    ]);
  } else assert.deepEqual(Object.keys(w.on), ['workflow_dispatch']);
  for (const job of Object.values(w.jobs)) {
    assert.equal(job.permissions, undefined);
    for (const step of job.steps) {
      if (step.uses?.startsWith('actions/checkout@'))
        assert.equal(step.with?.['persist-credentials'], 'false');
      if (step.uses) assert.match(step.uses, /@[a-f0-9]{40}$/);
    }
  }
}
for (const [name, w] of Object.entries(files)) test(name, () => check(name, w));
test('reject automated triggers, duplicate keys and unguarded callers', () => {
  assert.throws(() => parse('on: push\non: workflow_dispatch\n'), /duplicate workflow key/);
  for (const name of ['pricing-check.yml', 'run-the-loop.yml', 'litellm-skills.yml']) {
    const copy = structuredClone(files[name]);
    check(name, copy);
    if (copy.on.workflow_call) delete copy.jobs.loop.if;
    else copy.on.schedule = [];
    assert.throws(() => check(name, copy), assert.AssertionError);
  }
});

function accepts(name, job, input) {
  const scripts = files[name + '.yml'].jobs[job].steps.map((s) => s.run || '').join('\n');
  const filter = scripts.match(/jq -e '([^']+)'/);
  assert.ok(filter);
  const result = spawnSync('jq', ['-e', filter[1]], {
    input: JSON.stringify(input),
    encoding: 'utf8',
  });
  assert.ok([0, 1].includes(result.status), result.stderr || result.error?.message);
  return result.status === 0;
}
test('report checks require evidence and reject reported failures', () => {
  for (const [name, key, job] of [
    ['doc-urls-check', 'fail', 'check'],
    ['pricing-check', 'stale', 'check'],
  ]) {
    assert.ok(accepts(name, job, { summary: { exit: 0, [key]: 0 } }));
    for (const summary of [{}, { exit: 1, [key]: 0 }, { exit: 0, [key]: 2 }])
      assert.equal(accepts(name, job, { summary }), false);
  }
});
test('version reports require four probes, threshold compliance and current snippets', () => {
  const probes = ['5', '2', '99', '1'].map((threshold) => ({
    current: '1.0.0',
    drift: '0',
    threshold,
  }));
  const check = (rows) => accepts('version-drift-check', 'probe', rows);
  assert.ok(check(probes));
  assert.equal(check(probes.slice(1)), false);
  probes[0].drift = '5';
  assert.equal(check(probes), false);
  probes[0].drift = '4';
  probes[3]['snippet-stale'] = '20';
  assert.equal(check(probes), false);
});

const auditSteps = files['supply-chain-pr-comment.yml'].jobs.audit.steps;

test('manual supply chain requires both independent scanner outcomes', () => {
  const [first, second] = ['first', 'second'].map((id) =>
    auditSteps.find((step) => step.id === id),
  );
  assert.match(first.uses, /^gitleaks\/gitleaks-action@/);
  assert.match(second.uses, /^trufflesecurity\/trufflehog@/);
  assert.equal(first.env.GITLEAKS_LICENSE, '${{ secrets.GITLEAKS_LICENSE }}');
  assert.equal(second.with.extra_args, '--no-verification --fail-on-scan-errors');
  assert.equal(auditSteps[0].with['fetch-depth'], '0');
  for (const step of [first, second]) {
    assert.equal(step['continue-on-error'], 'true');
    assert.equal(step.if, undefined);
  }
  const gate = auditSteps.at(-1);
  assert.equal(
    gate.if,
    "always() && (steps.first.outcome != 'success' || steps.second.outcome != 'success')",
  );
  assert.equal(gate.run, 'exit 1');
  assert.equal(gate['continue-on-error'], undefined);
});

test('real report step binds rows, status and revision to one checkout', (t) => {
  const step = auditSteps.find((s) => s.name === 'Verify independent report');
  assert.equal(step.shell, 'bash');
  assert.equal(step.if, undefined);
  assert.equal(step['continue-on-error'], undefined);
  const cwd = realpathSync(mkdtempSync(join(tmpdir(), 'manual audit #')));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  mkdirSync(join(cwd, 'bin'));
  writeFileSync(
    join(cwd, 'bin/security-supply-chain.sh'),
    'printf "%s" "$REPORT"\nexit "$RESULT"\n',
  );
  const git = (...args) =>
    execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      env: { PATH: process.env.PATH, HOME: cwd, GIT_CONFIG_NOSYSTEM: '1' },
    }).trim();
  git('init', '-q');
  git(
    '-c',
    'user.name=Test',
    '-c',
    'user.email=test@example.invalid',
    'commit',
    '--allow-empty',
    '-qm',
    'fixture',
  );
  const revision = git('rev-parse', 'HEAD');
  const run = (body, status = 0, sha = revision) =>
    spawnSync('bash', ['-eo', 'pipefail', '-c', step.run], {
      cwd,
      encoding: 'utf8',
      timeout: 5000,
      env: {
        PATH: process.env.PATH,
        GITHUB_SHA: sha,
        RUNNER_TEMP: cwd,
        REPORT: body,
        RESULT: String(status),
      },
    });
  const report = {
    meta: { git_sha: git('rev-parse', '--short', 'HEAD'), project: cwd, skills_root: cwd },
    checks: ['sha-pin', 'no-git-deps', 'gitleaks', 'trufflehog', 'validate-packs'].map((name) => ({
      name,
      status: 'pass',
      details: 'checked',
    })),
    summary: { pass: 5, skip: 0, fail: 0, exit: 0 },
  };
  const valid = JSON.stringify(report);
  assert.equal(run(valid).status, 0);
  for (const [label, body] of [
    ['checkout', valid.replace('"project":', '"project":"private-marker","project":')],
    ['row', valid.replace('"status":', '"status":"fail","sta\\u0074us":')],
    ['summary', valid.replace('"exit":', '"exit":1,"exit":')],
    ['fraction', valid.replace('"pass":5', '"pass":5.000000000000000001')],
    ['boolean', valid.replace('"fail":0', '"fail":false')],
    ['constant', valid.replace('"checked"', 'NaN')],
  ]) {
    assert.notEqual(body, valid);
    const result = run(body);
    assert.ok(result.status > 0, label);
    assert.doesNotMatch(result.stdout + result.stderr, /private-marker/);
  }
  const skipped = structuredClone(report);
  skipped.checks[2].status = skipped.checks[3].status = 'skip';
  skipped.summary.pass = 3;
  skipped.summary.skip = 2;
  assert.equal(run(JSON.stringify(skipped)).status, 0);
  for (const body of [
    '',
    '{}',
    '{',
    valid + valid,
    JSON.stringify({ summary: { exit: 0, fail: 0 } }),
  ])
    assert.equal(run(body).status > 0, true, body);
  for (const change of [
    (r) => (r.meta.git_sha = 'wrong'),
    (r) => (r.meta.project = '/other'),
    (r) => (r.meta.skills_root = '/other'),
    (r) => r.checks.pop(),
    (r) => (r.checks[1].name = 'sha-pin'),
    (r) => (r.checks[2].status = 'fail'),
    (r) => (r.checks[4].status = 'skip'),
    (r) => (r.checks[3].status = 'unknown'),
    (r) => (r.summary.pass = 4),
    (r) => (r.summary.skip = 1),
    (r) => (r.summary.fail = 1),
    (r) => (r.summary.exit = 1),
  ]) {
    const changed = structuredClone(report);
    change(changed);
    assert.equal(run(JSON.stringify(changed)).status > 0, true, String(change));
  }
  assert.equal(run(valid, 7).status > 0, true);
  assert.equal(run(valid, 0, '0'.repeat(40)).status > 0, true);
});

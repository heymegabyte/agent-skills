import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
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
  if (name === 'run-the-loop.yml') {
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
  for (const name of ['pricing-check.yml', 'run-the-loop.yml']) {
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
    ['supply-chain-pr-comment', 'fail', 'audit'],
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

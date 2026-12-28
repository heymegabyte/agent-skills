import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const source = readFileSync(new URL('../.github/workflows/publish.yml', import.meta.url), 'utf8');

// Keep "on" as a string and reject duplicate keys rather than silently retaining the last.
function parse(input) {
  const parser = `
import json, sys, yaml
class UniqueLoader(yaml.BaseLoader):
    def construct_mapping(self, node, deep=False):
        values = super().construct_mapping(node, deep)
        if len(values) != len(node.value):
            raise ValueError('duplicate YAML key')
        return values
print(json.dumps(yaml.load(sys.stdin, Loader=UniqueLoader)))
`;
  return JSON.parse(
    execFileSync('python3', ['-c', parser], { input, encoding: 'utf8', stdio: 'pipe' }),
  );
}

function check(workflow) {
  assert.deepEqual(workflow.on, { workflow_dispatch: '' });
  assert.deepEqual(workflow.permissions, { contents: 'read' });
  assert.deepEqual(Object.keys(workflow.jobs).sort(), ['lint', 'validate']);
  assert.deepEqual(Object.keys(workflow).sort(), ['jobs', 'name', 'on', 'permissions']);
  assert.doesNotMatch(JSON.stringify(workflow), /\$\{\{|continue-on-error/);
  for (const job of Object.values(workflow.jobs)) {
    assert.deepEqual(Object.keys(job).sort(), ['runs-on', 'steps', 'timeout-minutes']);
    assert.equal(job['runs-on'], 'ubuntu-latest');
    assert.match(job.steps[0].uses, /^actions\/checkout@/);
    assert.equal(job.steps[0].with['persist-credentials'], 'false');
    for (const step of job.steps) {
      assert.equal(step.if, undefined);
      if (step.run) {
        assert.doesNotMatch(
          step.run,
          /(?:^|\s)(?:publish|--publish-instructions|gh release|git push)\b|push-generated-instructions\.sh|\|\|\s*true/m,
        );
      }
      if (step.uses) assert.match(step.uses, /^actions\/(checkout|setup-node)@[a-f0-9]{40}$/);
    }
  }
  const commands = (job) => job.steps.map((step) => step.run).join('\n');
  for (const required of [
    'validate-skills.sh',
    'eval-skill-router.py',
    'npm ci --ignore-scripts',
    'check-package-closure.mjs',
    'check-theme-tools-skill-integration.mjs',
    '--check-publish-instructions',
    'bounded-drift-detector.ts',
    'generated-instruction-push.test.mjs',
    'fleet-sync-destinations.test.mjs',
    'fleet-checkout-switch.test.py',
    'validate-packs.mjs',
    'check-platform-policy.py',
    'test_platform_policy.py',
    'check-doc-counts.sh',
    'check-skill-submodules.sh',
    'manual-publication.test.mjs',
  ])
    assert.ok(commands(workflow.jobs.validate).includes(required), required);
  for (const required of [
    'sha-pin-actions.mjs --check',
    'yamllint -d',
    'markdownlint-cli2@',
    'prettier@',
    'shellcheck -x',
    'shfmt -i',
    'actionlint ',
  ]) {
    assert.ok(commands(workflow.jobs.lint).includes(required), required);
  }
}

test('manual publication is limited to fixed read-only checks', () => check(parse(source)));

test('duplicate events cannot mask automatic triggers', () => {
  assert.throws(() => parse('on: push\non: workflow_dispatch\n'), /duplicate YAML key/);
});

test('reject mixed triggers, write access, publishing and missing validation', () => {
  const workflow = parse(source);
  check(workflow);
  for (const mutate of [
    (copy) => {
      copy.on.push = '';
    },
    (copy) => {
      copy.jobs.validate.permissions = { contents: 'write' };
    },
    (copy) => {
      copy.jobs.validate.steps.push({ run: 'npm publish' });
    },
    (copy) => {
      copy.jobs.validate.steps.push({
        run: 'node bin/gen-harness-manifests.mjs --publish-instructions',
      });
    },
    (copy) => {
      copy.jobs.lint.steps.pop();
    },
  ]) {
    const copy = structuredClone(workflow);
    mutate(copy);
    assert.throws(() => check(copy), assert.AssertionError);
  }
});

test('manual pin, YAML and actionlint checks include both extensions and hidden workflows', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'lint inputs '));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const dir = join(cwd, '.github/workflows');
  mkdirSync(dir, { recursive: true });
  const files = ['short.yml', 'long name.yaml', '.hidden.yml', '.hidden.yaml'];
  for (const name of [...files, 'ignore.yml.bak']) writeFileSync(join(dir, name), '');
  const { lint } = parse(source).jobs;
  for (const command of [
    'node scripts/sha-pin-actions.mjs --check',
    'yamllint -d',
    'actionlint "',
  ]) {
    const step = lint.steps.find((s) => s.run?.includes(command));
    assert.ok(step, command);
    assert.match(step.run, /shopt -s nullglob dotglob/);
    assert.match(
      step.run,
      /workflows=\(\.github\/workflows\/\*\.yml \.github\/workflows\/\*\.yaml\)/,
    );
    const start = step.run.indexOf('shopt -s nullglob dotglob');
    const invocation = step.run.slice(start);
    const tool = command.split(' ')[0];
    const script = tool + '() { printf "%s\\0" "$@"; }\n' + invocation;
    const args = execFileSync('bash', ['-e', '-c', script], { cwd, encoding: 'utf8' }).split('\0');
    assert.deepEqual(
      args.filter((arg) => arg.startsWith('.github/workflows/')).sort(),
      files.map((name) => '.github/workflows/' + name).sort(),
    );
  }
});

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const root = join(import.meta.dirname, '..');
const read = file => readFileSync(join(root, file), 'utf8');
const rule = id => read('rules/' + id + '.md');
const greenfield = rule('greenfield-saas-prompt-hydration');

test('planning descriptions distinguish the decisions they support', () => {
  for (const [id, scope] of Object.entries({
    'context-hydration': /evidence.*architecture/i,
    'greenfield-saas-prompt-hydration': /complete product.*focused/i,
    'evidence-gated-autonomous-orchestration': /review.*contract.*verification/i,
    'openspec-operating-contract': /read-only.*durable/i,
    'theme-tools-skill-integration': /theme\.tools.*consumer/i,
  })) {
    const description = rule(id).split('\n---\n')[0].match(/^description: "?(.+?)"?$/m)?.[1];
    assert.match(description, /^Use when /, id);
    assert.match(description, scope, id);
  }
});

test('the package carries the referenced authority and ownership contracts', () => {
  for (const [id, file, required] of [
    ['openspec-operating-contract', 'control-plane/DELIVERY-TRACE.md', 'delivery-trace.json'],
    ['evidence-gated-autonomous-orchestration', 'control-plane/CONFERENCE-REVIEW.md', 'sequential-single-agent'],
    ['theme-tools-skill-integration', 'config/theme-tools-skill-map.json', '@theme'],
  ]) {
    assert.ok(rule(id).includes(file));
    assert.ok(read(file).includes(required));
  }
  assert.match(rule('evidence-gated-autonomous-orchestration'), /openspec-change-ownership\.md/);
});

test('the documented intake command preserves scope and never infers readiness from exit status', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'planning example '));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const wrapper = JSON.parse(read('package.json')).bin['emdash-hydrate-prompt'];
  const command = greenfield.split('```bash\n')[1].split('\n```')[0].replace(/\\\n\s*/g, '');
  const expected = 'printf \'%s\' "$ORIGINAL_REQUEST" | node "$AGENT_SKILLS_ROOT/' + wrapper +
    '" --prompt-stdin --checkout "$PROJECT_ROOT" --cascade --format brief';
  assert.equal(command, expected);
  for (const [prompt, route] of [
    ['clone Notion\nInclude 100% of agreed workflows.', 'greenfield-saas'],
    ['Fix the typo in the README', 'focused-change'],
  ]) {
    const env = { HOME: cwd, PATH: process.env.PATH, ORIGINAL_REQUEST: prompt, PROJECT_ROOT: cwd, AGENT_SKILLS_ROOT: root };
    for (const format of ['brief', 'json']) {
      const result = spawnSync('bash', ['-o', 'pipefail', '-c', command.replace(/brief$/, format)], {
        cwd, env, encoding: 'utf8', timeout: 30000,
      });
      assert.ifError(result.error);
      assert.equal(result.status, 0, result.stderr);
      if (format === 'brief') {
        assert.ok(result.stdout.includes(route));
        continue;
      }
      const report = JSON.parse(result.stdout);
      assert.equal(report.route, route);
      assert.equal(report.originalRequest, prompt);
      assert.equal(report.cascade, undefined);
      if (route === 'greenfield-saas') assert.equal(report.decisionReadiness.architectureReady, false);
    }
  }
  assert.equal(readdirSync(cwd).includes('openspec'), false);
});

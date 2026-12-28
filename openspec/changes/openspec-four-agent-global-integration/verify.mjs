import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const rule = readFileSync(new URL('../../../rules/openspec-operating-contract.md', import.meta.url), 'utf8');
const tools = rule.match(/^openspec init --tools ([\w,-]+)$/m)?.[1];
const yaml = rule.match(/^```yaml\n(rules:\n[\s\S]*?)^```$/m)?.[1];
assert.equal(tools, 'claude,codex,gemini,opencode,agents');
assert.ok(yaml);

const scratch = mkdtempSync(join(tmpdir(), 'openspec-bootstrap-'));
const cwd = join(scratch, 'project');
const home = join(scratch, 'home');
const env = {
  PATH: process.env.PATH, HOME: home, CODEX_HOME: join(home, '.codex'),
  XDG_CONFIG_HOME: join(home, '.config'), XDG_DATA_HOME: join(home, '.local/share'),
  OPENSPEC_TELEMETRY: '0', CI: 'true',
};
const run = (...args) => execFileSync('openspec', args, { cwd, env, encoding: 'utf8', timeout: 30000 });
const read = path => readFileSync(join(cwd, path), 'utf8');
const change = 'verify-owner';
try {
  mkdirSync(cwd);
  mkdirSync(home);
  run('init', '--no-animation', '--tools', tools);
  const config = 'openspec/config.yaml';
  const initial = read(config);
  assert.doesNotMatch(initial, /^(rules|context):/m);
  const settings = initial + '\ncontext: Retain project conventions.\n' + yaml;
  writeFileSync(join(cwd, config), settings);
  run('new', 'change', change);
  const capability = join(cwd, 'openspec/changes', change, 'specs', 'change-ownership-workflow');
  mkdirSync(capability, { recursive: true });
  writeFileSync(join(capability, 'spec.md'), readFileSync(new URL('./specs/change-ownership-workflow/spec.md', import.meta.url)));
  const check = () => {
    assert.equal(read(config), settings);
    for (const artifact of ['proposal', 'specs', 'design', 'tasks']) {
      const result = JSON.parse(run('instructions', artifact, '--change', change, '--json'));
      assert.equal(result.context, 'Retain project conventions.');
      assert.equal(result.rules.filter(line => line.includes('owner')).length, 1, artifact);
    }
    const validation = JSON.parse(run('validate', '--all', '--strict', '--json'));
    assert.deepEqual(validation.items.map(item => [item.id, item.valid]), [[change, true]]);
    // OpenSpec 1.15 shares .agents skills between Codex and the universal integration.
    return ['.claude', '.agents', '.gemini', '.opencode'].flatMap(client =>
      ['propose', 'apply-change', 'archive-change'].map(action => {
        const skill = read(client + '/skills/openspec-' + action + '/SKILL.md');
        assert.ok(skill.includes('name: openspec-' + action));
        return skill;
      }));
  };
  const baseline = check();
  run('update');
  assert.deepEqual(check(), baseline);
  run('update');
  assert.deepEqual(check(), baseline);
  const plan = JSON.parse(run('update', '--dry-run', '--json'));
  assert.deepEqual(plan.failures, []);
  assert.deepEqual(plan.changes, []);
  console.log('Verified four artifact rules, twelve skill files, a strict change and two updates.');
} finally {
  rmSync(scratch, { recursive: true, force: true });
}

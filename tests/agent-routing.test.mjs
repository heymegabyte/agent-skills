import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const rules = '## Agent routing\n- **Opus** — a\n- **Sonnet** — b\n- **Haiku** — c\n';

function fixture(t, packaged = false) {
  const temporary = mkdtempSync(join(tmpdir(), 'routing test-'));
  t.after(() => rmSync(temporary, { recursive: true, force: true }));
  const root = packaged ? join(temporary, 'package') : temporary;
  for (const folder of ['agents', 'rules', 'bin/lib'])
    mkdirSync(join(root, folder), { recursive: true });
  for (const file of [
    'check-agent-routing.sh',
    'lib/emit-json.sh',
    'lib/agent_metadata.py',
    'lib/skill_metadata.py',
  ]) {
    copyFileSync(new URL('../bin/' + file, import.meta.url), join(root, 'bin', file));
  }
  const write = (path, text) => writeFileSync(join(root, path), text);
  const claim = (text) => write('rules/model-routing.md', text);
  claim(rules);
  for (const [agent, model] of Object.entries({ a: 'opus', b: 'sonnet', c: 'haiku' })) {
    write('agents/' + agent + '.md', '---\nmodel: ' + model + '\n---\n');
  }
  const run = (...args) =>
    spawnSync('bash', [join(root, 'bin/check-agent-routing.sh'), ...args], {
      encoding: 'utf8',
      timeout: 10000,
    });
  function check(status) {
    const result = run('--json');
    assert.equal(result.status, status, result.stderr + result.stdout);
    assert.equal(result.stderr, '');
    const report = JSON.parse(result.stdout);
    assert.equal(report.summary.exit, status);
    assert.equal(report.summary.clean + report.summary.drifted, 3);
    assert.equal(report.meta.filter, 'default');
    assert.equal(Boolean(report.drift.length), Boolean(status));
    return report.drift;
  }
  return { root, write, claim, run, check };
}

test('routing reads leading YAML, sibling aliases and active lists across line endings', (t) => {
  const { root, write, claim, check } = fixture(t);
  write('agents/a.md', '\uFEFF---\r\nmodel: "claude-opus-4-8[1m]" # pinned\r\n---\r\nmodel: haiku');
  symlinkSync('a.md', join(root, 'agents/alias.md'));
  claim(
    (
      '~~~md\n' +
      rules +
      '~~~\n' +
      rules.replace('— a', '— a, alias') +
      '## More\n- **Opus** — ignored'
    ).replaceAll('\n', '\r\n'),
  );
  check(0);
});

test('routing rejects missing or malformed metadata and unclaimed unknown profiles', (t) => {
  const { write, check } = fixture(t);
  for (const text of [
    '---\n---\nmodel: opus',
    '---\nmodel: opus\nmodel: haiku\n---',
    '---\nmodel: opus',
  ]) {
    write('agents/a.md', text);
    assert.ok(check(1).some((entry) => entry.kind === 'invalid_profile'));
  }
  write('agents/a.md', '---\nmodel: opus\n---');
  write('agents/d.md', '---\nmodel: unknown\n---');
  assert.ok(check(1).some((entry) => entry.agent === 'd'));
});

test('routing rejects absent inputs, duplicate claims and repeated sections', (t) => {
  const { root, claim, check } = fixture(t);
  for (const text of [
    rules + rules,
    rules.replace('— a', '— a, a'),
    rules + '- **Opus** — a',
    rules + '- **Other** — x',
  ]) {
    claim(text);
    check(1);
  }
  rmSync(join(root, 'agents'), { recursive: true });
  rmSync(join(root, 'rules/model-routing.md'));
  check(1);
});

test('routing reports both directions and keeps human diagnostics on stderr', (t) => {
  const { claim, run, check } = fixture(t);
  check(0);
  claim(rules.replace('— a', '— b').replace('Sonnet** — b', 'Sonnet** — a'));
  assert.deepEqual(
    check(1).filter((entry) => entry.agent === 'a'),
    [
      { tier: 'Opus', agent: 'a', kind: 'missing_from_rule' },
      { tier: 'Sonnet', agent: 'a', kind: 'missing_from_agents' },
    ],
  );
  const human = run();
  assert.equal(human.status, 1);
  assert.equal(human.stdout, '');
  assert.match(human.stderr, /drift detected/);
  assert.equal(run('--typo').status, 2);
});

test('routing excludes inactive declarations and rejects dangling aliases', (t) => {
  const { root, claim, check } = fixture(t);
  for (const text of [
    '<!--\n' + rules + '-->',
    '```md\n' + rules + '```',
    rules.replace('## Agent routing', '## Agent routing example'),
    rules.replace('- **Haiku** — c', ''),
    rules + '  - **Opus** — a',
  ]) {
    claim(text);
    check(1);
  }
  claim(rules);
  symlinkSync('unknown.md', join(root, 'agents/alias.md'));
  assert.ok(check(1).some((entry) => entry.kind === 'invalid_profile' && entry.agent === 'alias'));
});

test('routing verifies omitted aliases only in a matching npm package', (t) => {
  const { root, write, claim, check } = fixture(t, true);
  const identity = { name: '@heymegabyte/agent-skills', version: '1.0.0' };
  write('package.json', JSON.stringify(identity));
  const manifest = (exclude) =>
    write('jsr.json', JSON.stringify({ ...identity, publish: { exclude } }));
  const router = (target) =>
    write('_router.md', '## Agent Library\n- `' + target + '` (`alias`)\n');
  router('a');
  claim(rules.replace('— a', '— a, alias'));
  manifest(['agents/alias.md']);
  check(0);
  router('b');
  check(1);
  router('a');
  manifest(['agents/*.md']);
  check(1);
  manifest(['agents/alias.md']);
  write('.git', 'gitdir: ../missing\n');
  check(1);
  symlinkSync('a.md', join(root, 'agents/alias.md'));
  check(0);
});

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('../', import.meta.url));
const script = 'bin/deepseek-routing.sh';
const targets = ['architect', 'security-reviewer', 'completeness-checker', 'test-writer',
  'code-simplifier', 'changelog-generator', 'visual-qa', 'content-writer'];

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'agent coverage '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'bin/lib'), { recursive: true });
  mkdirSync(join(root, 'agents'));
  for (const file of [script, 'bin/lib/skill_metadata.py', 'bin/lib/agent_metadata.py']) copyFileSync(join(source, file), join(root, file));
  const path = name => join(root, 'agents', name + '.md');
  const write = (name, text) => writeFileSync(path(name), text);
  targets.forEach((name, index) => write(name, '---\nmodel: ' + (index < 3 ? 'opus' : 'sonnet') + '\n---\n'));
  writeFileSync(join(root, 'bin/opencode'), '#!/bin/sh\nprintf "fixture launched"\n', { mode: 0o755 });
  writeFileSync(join(root, 'bin/curl'), '#!/bin/sh\ntouch "$HOME/warmed"\nexit 1\n', { mode: 0o755 });
  function run(...args) {
    const env = { PATH: join(root, 'bin') + ':' + process.env.PATH, HOME: root, DEEPSEEK_API_KEY: 'fixture', DEEPSEEK_API_BASE: 'https://fixture.invalid', LANG: 'en_US.UTF-8' };
    const result = spawnSync('/bin/bash', [join(root, script), ...args], { env, cwd: tmpdir(), encoding: 'utf8', timeout: 5000 });
    assert.ifError(result.error);
    return result;
  }
  function report(status) {
    const result = run('agent-coverage', '--json');
    assert.equal(result.status, status, result.stderr);
    return JSON.parse(result.stdout);
  }
  return { write, path, run, report, warmed: () => existsSync(join(root, 'warmed')) };
}

test('quoted tiers, CRLF, nested fields, comments and extra agents count once', t => {
  const f = fixture(t);
  f.write('test-writer', "---\r\nmodel: 'sonnet' # routing\r\n---\r\nmodel: opus\r\n");
  f.write('architect', '---\nmodel: "opus"\n---\n');
  f.write('extra', "---\nsettings:\n  model: opus\nmodel: 'haiku'\n---\n");
  assert.deepEqual(f.report(0), {
    pro: { want: 'opus', missing: '', wrong: '' },
    flash: { want: 'sonnet|haiku', missing: '', wrong: '' },
    frontier: { want: 'opus|sonnet|haiku', missing: '', wrong: '' },
    flash_share: { agents: 5, total: 9 }, drift: false,
  });
  assert.match(f.run('agent-coverage').stdout, /5\/9 \(56%\)/);
  for (const [agent, model] of [['architect', 'deepseek-v4-pro'], ['test-writer', 'deepseek-flash'], ['extra', 'deepseek-flash']]) {
    const result = f.run('resolve', agent);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, model + '\n');
  }
});

test('missing files and wrong target tiers stay in their original JSON buckets', t => {
  const f = fixture(t);
  rmSync(f.path('architect'));
  f.write('code-simplifier', '---\nmodel: opus\n---\n');
  const data = f.report(1);
  assert.equal(data.pro.missing.trim(), 'architect');
  assert.equal(data.flash.wrong.trim(), 'code-simplifier:opus');
  assert.equal(data.drift, true);
  assert.deepEqual(data.flash_share, { agents: 3, total: 7 });
});

test('unusable agent metadata cannot fall through to a body model or an empty result', t => {
  const f = fixture(t);
  for (const header of ['model: sonnet', '---\nmodel: sonnet', '---\nname: test\n---\nmodel: sonnet',
    '---\nmodel: sonnet\nmodel: opus\n---', '---\nmodel: [sonnet]\n---', '---\nmodel: [\n---',
    "---\nmodel: 'unknown\\\"type'\n---"]) {
    f.write('test-writer', header + '\n');
    const data = f.report(1);
    assert.match(data.flash.wrong, /test-writer:/);
    assert.deepEqual(data.flash_share, { agents: 3, total: 8 });
    const result = f.run('resolve', 'test-writer');
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
  }
});

test('an invalid non-target profile is visible in coverage', t => {
  const f = fixture(t);
  f.write('extra', '---\nmodel: unknown\n---\n');
  const data = f.report(1);
  assert.deepEqual(data.invalid, ['extra']);
  assert.match(f.run('agent-coverage').stdout, /extra/);
  assert.deepEqual(data.flash_share, { agents: 4, total: 9 });
});

test('local modes reject ambiguous arguments and parent paths', t => {
  const f = fixture(t);
  for (const args of [['agent-coverage', '--jsno'], ['agent-coverage', '--json', '--json'],
    ['resolve', '../agents/architect'], ['resolve', 'architect', 'extra'], ['resolve', 'missing']]) {
    const result = f.run(...args);
    assert.equal(result.status, 2, args.join(' '));
    assert.equal(result.stdout, '');
  }
});

test('sibling aliases count by filename and links outside agents are invalid', t => {
  const f = fixture(t);
  rmSync(f.path('test-writer'));
  f.write('qa-verification', "---\nmodel: 'sonnet'\n---\n");
  symlinkSync('qa-verification.md', f.path('test-writer'));
  assert.deepEqual(f.report(0).flash_share, { agents: 5, total: 9 });
  assert.equal(f.run('resolve', 'test-writer').stdout, 'deepseek-flash\n');
  f.write('../outsider', '---\nmodel: opus\n---\n');
  symlinkSync('../outsider.md', f.path('link'));
  assert.deepEqual(f.report(1).invalid, ['link']);
  assert.equal(f.run('resolve', 'link').status, 2);
});

test('archives resolve omitted aliases from canonical profiles without adding filenames', t => {
  const f = fixture(t);
  rmSync(f.path('test-writer'));
  for (const [name, aliases] of [
    ['qa-verification', ['test-writer']], ['ceo', ['meta-orchestrator']],
    ['theme-tools-designer', ['theme.tools-designer', 'ui-ux-designer']],
    ['hr', ['hr-director']], ['fullstack-engineer', ['full-stack-engineer']],
  ]) {
    const pro = name === 'ceo';
    f.write(name, '---\nmodel: ' + (pro ? 'opus' : 'sonnet') + '\n---\n');
    for (const alias of aliases) {
      assert.equal(f.run('resolve', alias).stdout, pro ? 'deepseek-v4-pro\n' : 'deepseek-flash\n');
    }
  }
  assert.deepEqual(f.report(0).flash_share, { agents: 7, total: 12 });
  f.write('qa-verification', '---\nmodel: opus\n---\n');
  assert.match(f.report(1).flash.wrong, /test-writer:opus/);
  f.write('qa-verification', '---\nmodel: sonnet\n---\n');
  for (const target of ['missing.md', 'hr.md']) {
    symlinkSync(target, f.path('test-writer'));
    assert.equal(f.run('resolve', 'test-writer').status, 2);
    assert.match(f.report(1).flash.wrong, /test-writer:/);
    rmSync(f.path('test-writer'));
  }
});

test('visual profiles and aliases stop before provider execution', t => {
  const f = fixture(t);
  symlinkSync('visual-qa.md', f.path('screens'));
  f.write('review', '---\nname: visual-qa\nmodel: sonnet\n---\n');
  for (const name of ['visual-qa', 'screens', 'review']) {
    for (const args of [['resolve', name], ['run', '-a', name], ['run', '--agent=' + name], ['run', '--agent', name]]) {
      const result = f.run(...args);
      assert.equal(result.status, 2, args.join(' '));
      assert.equal(result.stdout, '');
      assert.match(result.stderr, /visual review requires/);
    }
  }
  for (const args of [['-a', 'visual-qa', '-a', 'test-writer'], ['--agent='], ['-avisual-qa']]) {
    const result = f.run('run', ...args);
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
  }
  assert.equal(f.warmed(), false);
  assert.equal(f.run('run', '--agent=test-writer', 'check').stdout, 'fixture launched');
  assert.equal(f.warmed(), true);
});

test('visual profile coverage reports missing and malformed entries', t => {
  const f = fixture(t);
  rmSync(f.path('visual-qa'));
  assert.equal(f.report(1).frontier.missing.trim(), 'visual-qa');
  f.write('visual-qa', '---\nmodel: bogus\n---\n');
  assert.match(f.report(1).frontier.wrong, /visual-qa/);
});

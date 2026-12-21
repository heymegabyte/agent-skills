import { createHash } from 'node:crypto';
import { harnessMembers } from '../bin/lib/package-inventory.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('../', import.meta.url));
const generator = 'bin/gen-harness-manifests.mjs';
const policy = 'policies/operational-prompt-hydration.md';
const outputs = ['.codex-plugin/plugin.json', '.opencode/config.json', '.kimi-plugin/plugin.json'];
const plugin = '.claude-plugin/plugin.json';
const canonical = '---\npolicy_id: sample\npolicy_version: 1.0.0\n---\n\n> Shared rule.\n';
const dirs = ['openclaw-integration', 'mcp-estate-control-plane', 'paperclip-operations', 'paperclip-stage-verdict'];

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'manifest fixture '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const path = file => {
    assert.match(file, /^(?!.*(?:^|\/)\.{1,2}(?:\/|$))[^:\\/]+(?:\/[^:\\/]+)*$/);
    return join(root, file);
  };
  const read = file => readFileSync(path(file), 'utf8');
  const write = (file, data) => {
    mkdirSync(dirname(path(file)), { recursive: true });
    writeFileSync(path(file), data);
  };
  for (const file of [generator, 'bin/lib/skill-catalog.mjs', 'bin/lib/skill_metadata.py',
    'bin/manage-policy-blocks.ts', 'bin/cli-entrypoint.ts']) {
    write(file, readFileSync(join(source, file)));
  }
  const rules = JSON.parse(readFileSync(join(source, outputs[1]), 'utf8')).instructions;
  for (const rule of rules) write(rule, '# Rule\n');
  for (const dir of dirs) write(dir + '/SKILL.md', '---\nname: ' + dir + '\ndescription: Sample skill\n---\nUse the sample.\n');
  write(plugin, JSON.stringify({ version: '1.2.3', skills: dirs.map(dir => './' + dir) }));
  write(policy, canonical);
  const env = { PATH: process.env.PATH, HOME: root, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
  function invoke(command, args) {
    const result = spawnSync(command, args, { cwd: root, env, encoding: 'utf8', timeout: 15000 });
    assert.ifError(result.error);
    return result;
  }
  function ok(result) {
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  }
  const run = (...args) => invoke(process.execPath, [generator, ...args]);
  const inventory = () => ok(invoke(process.execPath, ['--input-type=module', '-e',
    'import { PUBLISH_INSTRUCTION_TARGETS } from "./' + generator + '"; console.log(JSON.stringify(PUBLISH_INSTRUCTION_TARGETS));']));
  const git = (...args) => ok(invoke('git', args)).trim();
  function checkout() {
    const targets = JSON.parse(inventory().trim().split('\n').at(-1));
    assert.equal(new Set(targets).size, 32);
    for (const file of targets) write(file, '# Local\n');
    git('init', '-q');
    git('add', '.');
    git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.org', 'commit', '-qm', 'fixture');
    return { targets, args: ['--source-root', root, '--expected-revision', git('rev-parse', 'HEAD'), '--json'] };
  }
  return { path, read, write, run, ok, inventory, checkout };
}

test('imports are inert and invalid CLI modes cannot generate manifests', t => {
  const f = fixture(t);
  f.write(outputs[0], 'local');
  const receipt = f.inventory();
  assert.equal(f.read(outputs[0]), 'local');
  assert.equal(JSON.parse(receipt).length, 32);
  for (const args of [['--chek'], ['--check', '--list-skill-paths'], ['--source-root', '.'], ['--json'],
    ['--check', '--check'], ['--publish-instructions', '--check-publish-instructions']]) {
    assert.equal(f.run(...args).status, 1, args.join(' '));
    assert.equal(f.read(outputs[0]), 'local');
  }
});

test('invalid release metadata and body lookalikes cannot become manifest fields', t => {
  const f = fixture(t);
  const data = JSON.parse(f.read(plugin));
  f.write(outputs[0], 'local');
  for (const value of [{ version: 123 }, { version: '1.0' }, { version: '1.2.3-01' }, { skills: data.skills.slice(1) },
    { skills: [...data.skills, data.skills[0]] }]) {
    f.write(plugin, JSON.stringify({ ...data, ...value }));
    assert.equal(f.run().status, 1);
    assert.equal(f.read(outputs[0]), 'local');
  }
  f.write(plugin, JSON.stringify(data));
  for (const broken of ['No frontmatter\n' + canonical, canonical.replace('sample', ''),
    canonical.replace('sample', 'sample\npolicy_id: other'), canonical.replace('1.0.0', 'bad'),
    canonical.replace('sample', 'sample\npolicy_id : other')]) {
    f.write(policy, broken);
    assert.equal(f.run().status, 1);
    assert.equal(f.read(outputs[0]), 'local');
  }
});

test('redirected final manifest prevents earlier replacements', t => {
  const f = fixture(t);
  f.write(outputs[0], 'local');
  f.write(outputs[1], 'local inventory');
  mkdirSync(f.path('other'));
  symlinkSync(f.path('other'), f.path('.kimi-plugin'));
  assert.equal(f.run().status, 1);
  assert.equal(f.read(outputs[0]), 'local');
  assert.equal(f.read(outputs[1]), 'local inventory');
  assert.throws(() => f.read('other/plugin.json'), { code: 'ENOENT' });
});

test('list and check are read-only and repeat generation preserves files', t => {
  const f = fixture(t);
  assert.deepEqual(f.ok(f.run('--list-skill-paths')).trim().split('\n'), [...dirs].sort().map(dir => dir + '/SKILL.md'));
  assert.equal(f.run('--check').status, 1);
  f.ok(f.run());
  const original = outputs.map(file => statSync(f.path(file), { bigint: true }).mtimeNs);
  f.ok(f.run());
  f.ok(f.run('--check'));
  assert.deepEqual(outputs.map(file => statSync(f.path(file), { bigint: true }).mtimeNs), original);
  const digest = 'sha256:' + createHash('sha256').update(canonical).digest('hex');
  for (const file of outputs) assert.equal(JSON.parse(f.read(file)).policy.source_digest, digest);
  const inventory = JSON.parse(f.read(outputs[1]));
  assert.deepEqual(inventory.skills.map(skill => skill.path), f.ok(f.run('--list-skill-paths')).trim().split('\n'));
  f.write(outputs[1], 'drift');
  assert.equal(f.run('--check').status, 1);
  assert.equal(f.read(outputs[1]), 'drift');
});

test('missing, malformed and linked final policy targets leave earlier instructions untouched', t => {
  const f = fixture(t);
  const { args, targets } = f.checkout();
  const last = targets.at(-1);
  rmSync(f.path(last));
  for (const setup of [() => {}, () => f.write(last, Buffer.from([0xff])), () => f.write(last, '<!-- EMDASH:POLICY:END -->'), () => {
    rmSync(f.path(last));
    f.write('other', 'outside');
    symlinkSync(f.path('other'), f.path(last));
  }]) {
    setup();
    assert.equal(f.run('--publish-instructions', ...args).status, 1);
    for (const target of targets.slice(0, -1)) assert.equal(f.read(target), '# Local\n');
  }
  assert.equal(f.read('other'), 'outside');
});

test('verified Git root produces complete repeatable JSON receipts', t => {
  const f = fixture(t);
  const { args, targets } = f.checkout();
  const wrong = f.run('--publish-instructions', ...args.slice(0, 3), '0'.repeat(40), '--json');
  assert.equal(wrong.status, 1);
  assert.match(wrong.stderr, /revision mismatch/);
  assert.equal(f.run('--publish-instructions', ...args, '--check').status, 1);
  assert.equal(f.run('--publish-instructions', ...args, '--expected-revision', 'wrong').status, 1);
  assert.equal(f.run('--publish-instructions', ...args, '--previous-canonical').status, 1);
  assert.equal(f.read(targets[0]), '# Local\n');
  const first = JSON.parse(f.ok(f.run('--publish-instructions', ...args)));
  const hex = createHash('sha256').update(canonical).digest('hex');
  function expected(mode, changed) {
    return { ok: true, mode, expectedRevision: args[3], policySourceRevision: hex.slice(0, 40),
      targets: targets.map(target => ({ target, changed, policyId: 'sample', version: '1.0.0',
        digest: 'sha256:' + hex, sourceRevision: hex.slice(0, 40) })) };
  }
  assert.deepEqual(first, expected('install', true));
  const snapshot = () => targets.map(file => [f.read(file), statSync(f.path(file), { bigint: true }).mtimeNs]);
  const before = snapshot();
  for (const [body] of before) {
    assert.match(body, /^# Local\n<!-- EMDASH:POLICY:BEGIN/);
    assert.ok(body.includes('sha256:' + hex));
    assert.ok(body.includes('Shared rule.'));
  }
  for (const mode of ['--check-publish-instructions', '--publish-instructions']) {
    const receipt = JSON.parse(f.ok(f.run(mode, ...args)));
    assert.deepEqual(receipt, expected(mode.includes('check') ? 'check' : 'install', false));
    assert.deepEqual(snapshot(), before);
  }
  const nested = f.run('--publish-instructions', '--source-root', f.path('bin'), ...args.slice(2));
  assert.equal(nested.status, 1);
  assert.match(nested.stderr, /checkout root/);
});

for (const [kind, asset] of [
  ['skill', dirs[0] + '/SKILL.md'],
  ['reference', dirs[0] + '/sample.md'],
  ['rule', 'rules/always.md'],
]) test('reject unusable ' + kind + ' content before replacing manifests', t => {
  const f = fixture(t);
  if (kind === 'reference') {
    const skill = dirs[0] + '/SKILL.md';
    f.write(skill, f.read(skill).replace('description:', 'submodules: [sample.md]\ndescription:'));
    f.write(asset, 'Reference text.\n');
  }
  f.ok(f.run());
  const before = outputs.map(f.read);
  const content = f.read(asset);
  function reject() {
    const checked = f.run('--check');
    assert.equal(checked.status, 1);
    assert.ok(checked.stderr.includes(asset), checked.stderr);
    assert.deepEqual(outputs.map(f.read), before);
    f.write(outputs[0], 'pending');
    assert.equal(f.run().status, 1);
    assert.deepEqual(outputs.map(f.read), ['pending', ...before.slice(1)]);
    f.write(outputs[0], before[0]);
  }
  f.write(asset, kind === 'skill' ? content.replace('Use the sample.', '   ') : ' \t\n');
  reject();
  f.write(asset, Buffer.from([0xff]));
  reject();
  f.write('other.md', content);
  rmSync(f.path(asset));
  symlinkSync(f.path('other.md'), f.path(asset));
  reject();
});

test('package closure respects client-specific paths and rejects malformed companion lists', () => {
  const skills = [{ path: 'example/SKILL.md' }];
  const instructions = ['rules/example.md'];
  assert.deepEqual(harnessMembers(outputs[0], { files: instructions, skills: './.agents/skills/' }), instructions);
  assert.deepEqual(harnessMembers(outputs[1], { instructions, skills }), [...instructions, skills[0].path]);
  assert.deepEqual(harnessMembers(outputs[2], { skills: [{ path: '../example/SKILL.md' }] }), [skills[0].path]);
  for (const file of ['.', 'a/../b', 'a//b', 'C:/b', 'C:b', 'a\\b', 'a/', 'a\0b', ' b']) {
    assert.throws(() => harnessMembers(outputs[0], { files: [file] }), /files/);
    assert.throws(() => harnessMembers(outputs[2], { skills: [{ path: '../' + file }] }), /skills/);
  }
  assert.throws(() => harnessMembers(outputs[1], { instructions, skills: [...skills, ...skills] }), /skills/);
  assert.throws(() => harnessMembers(outputs[2], { skills }), /skills/);
  for (const invalid of [undefined, null, '', [], [null], ['/outside'], ['../outside'], [{ path: '../../outside' }], [' '], [{}], [{ path: ' ' }]]) {
    assert.throws(() => harnessMembers(outputs[1], { instructions: invalid, skills }), /instructions/);
    assert.throws(() => harnessMembers(outputs[1], { instructions, skills: invalid }), /skills/);
    assert.throws(() => harnessMembers(outputs[2], { skills: invalid }), /skills/);
    assert.throws(() => harnessMembers(outputs[0], { files: invalid }), /files/);
  }
});

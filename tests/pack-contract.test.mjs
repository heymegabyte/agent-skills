import { strict as assert } from 'node:assert';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

const repo = join(import.meta.dirname, '..');

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'pack contract '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const file of ['bin/lib', 'scripts/validate-packs.mjs', 'bin/check-pack-frontmatter.sh']) {
    cpSync(join(repo, file), join(root, file), { recursive: true });
  }
  function put(path, text) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  const pack = (name, members) => put('_packs/' + name + '.yml',
    'name: ' + name + '\ndescription: Fixture\nmembers:\n' + members.map(x => '  - ' + x + '\n').join(''));
  const run = (...args) => spawnSync(process.execPath, ['scripts/validate-packs.mjs', ...args], { cwd: root, encoding: 'utf8', timeout: 5000 });
  const claims = (args = ['--json']) => spawnSync('bash', ['bin/check-pack-frontmatter.sh', ...args], {
    cwd: root, encoding: 'utf8', timeout: 5000,
  });
  put('rules/shared.md', "---\npack: 'core'\n---\npack: bogus\n");
  put('01-example/SKILL.md', '---\nname: example\ndescription: Example\npack: core\n---\n');
  put('bin/check.mjs', 'throw Error("must never run")');
  pack('core', ['01-example', 'rules/shared', 'bin/check']);
  return { put, pack, run, claims, root };
}

test('single-quoted rule claims count and body examples are ignored', t => {
  const { claims, put, run } = fixture(t);
  const result = claims();
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.equal(JSON.parse(result.stdout).summary.total_rules, 1);
  put('rules/shared.md', "---\npack: 'missing'\n---\n");
  assert.equal(claims().status, 1);
  assert.equal(run().status, 1);
});

test('reject malformed and ambiguous pack declarations, including a hidden duplicate', t => {
  const { put, run } = fixture(t);
  const valid = run();
  assert.equal(valid.status, 0, valid.stderr);
  for (const extra of [
    'name: wrong\ndescription: D\nmembers:\n  - rules/shared',
    'name: bad\ndescription: false\nmembers:\n  - rules/shared',
    'name: bad\ndescription: D\nmembers: []',
    'name: bad\ndescription: D\nmembers: [rules/shared]',
    'name: bad\ndescription: D\nmembers:\n  - rules/shared\n  - rules/shared',
    'name: bad\ndescription: D\nmembers:\n  - rules/shared\nmembers:\n  - 01-example',
    'name: bad\ndescription: D\nmembers:\n  - unknown',
    'name: bad\ndescription: D\nmembers:\n  - bin/absent',
    'name: bad\ndescription: D\nmembers:\n  - 01-example/subpath',
  ]) {
    put('_packs/bad.yml', extra + '\n');
    const result = run();
    assert.equal(result.status, 1, extra);
    assert.match(result.stderr, /bad\.yml/);
  }
});

test('a missing entry, missing helper, or orphaned skill fails validation', t => {
  const { root, put, run } = fixture(t);
  rmSync(join(root, '01-example/SKILL.md'));
  assert.equal(run().status, 1);
  put('01-example/SKILL.md', '---\nname: example\ndescription: Example\n---');
  rmSync(join(root, 'bin/check.mjs'));
  assert.equal(run().status, 1);
  put('bin/check.mjs', '');
  put('02-lost/SKILL.md', '---\nname: lost\ndescription: Lost\n---');
  assert.equal(run().status, 1);
});

test('overlap reviews bind exact sets and expire on membership changes', t => {
  const { run, put, pack } = fixture(t);
  pack('a', ['rules/shared']);
  pack('b', ['rules/shared']);
  assert.match(run().stderr, /shared/);
  put('.validate-packs-ignore', 'shared a b core\n');
  assert.equal(run().stderr, '');
  pack('c', ['rules/shared']);
  assert.match(run().stderr, /shared/);
});

test('the offline hook sees every validated routable member in order', () => {
  const result = spawnSync('python3', ['-B', '-c', `
import importlib.util, sys
from pathlib import Path
sys.path.insert(0, "bin/lib")
from pack_contract import pack_members, yaml
spec = importlib.util.spec_from_file_location("router", "bin/skill-router.py")
router = importlib.util.module_from_spec(spec)
spec.loader.exec_module(router)
router.PACKS_DIR = Path("_packs")
packs = pack_members()
runtime = router.all_packs()
assert set(runtime) == set(packs)
for name in packs:
    declared = yaml.safe_load((router.PACKS_DIR / (name + ".yml")).read_text())["members"]
    assert runtime[name] == [m for m in declared if not m.startswith("bin/")], name
`], { cwd: repo, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
});

test('pack claim reports retain UTF-8 BOM declarations and summarize unclaimed rules', t => {
  const { claims, run, put, root } = fixture(t);
  put('rules/missing.md', '\uFEFF---\npack: missing\n---\n');
  put('rules/skipped.md', '# Plain markdown\n');
  const result = claims();
  assert.equal(result.status, 1);
  const { meta, summary, drift } = JSON.parse(result.stdout);
  assert.ok(meta.repo && meta.git_sha && meta.generated_at);
  assert.deepEqual(summary, { total_rules: 2, total_packs: 1, drift_count: 1, pass: 1, fail: 1, skip: 1, exit: 1 });
  assert.equal(drift[0].rule, 'missing');
  const human = claims([]);
  assert.equal(human.status, 1);
  assert.equal(human.stdout, '');
  assert.match(human.stderr, /missing.*actual→NONE/);
  rmSync(join(root, 'rules/missing.md'));
  rmSync(join(root, 'rules/skipped.md'));
  put('rules/shared.md', '\uFEFF---\npack: missing\n---\n');
  assert.equal(run().status, 1);
});

test('pack claims reject unavailable inventory and linked rules', t => {
  const { claims, root, run } = fixture(t);
  rmSync(join(root, 'rules/shared.md'));
  symlinkSync('../01-example/SKILL.md', join(root, 'rules/shared.md'));
  assert.equal(claims().status, 1);
  assert.equal(run().status, 1);
  rmSync(join(root, 'rules'), { recursive: true });
  assert.equal(claims().status, 1);
});

test('pack claims reject unknown arguments', t => {
  const { claims } = fixture(t);
  assert.equal(claims(['--jsno']).status, 2);
});

test('pack claims withhold reports when metadata or parser output is missing', t => {
  const { claims, root, put } = fixture(t);
  rmSync(join(root, 'bin/lib/emit-json.sh'));
  const missing = claims();
  assert.notEqual(missing.status, 0);
  assert.equal(missing.stdout, '');
  assert.equal(claims([]).status, 0);
  put('bin/lib/pack_contract.py', 'print("{}")\n');
  const malformed = claims([]);
  assert.notEqual(malformed.status, 0);
  assert.doesNotMatch(malformed.stderr, /0 drift|claims match/);
});

test('review records must be local files with distinct canonical owners', t => {
  const { root, run, put } = fixture(t);
  const name = '.validate-packs-ignore';
  const file = join(root, name);
  const copy = join(root, 'review-copy');
  put('review-copy', 'shared a b core\n');
  symlinkSync(copy, file);
  for (const kind of ['linked', 'dangling', 'directory']) {
    if (kind === 'dangling') rmSync(copy);
    if (kind === 'directory') {
      rmSync(file);
      mkdirSync(file);
    }
    const result = run();
    assert.equal(result.status, 1, kind);
    assert.match(result.stderr, /regular.*review/);
  }
  rmSync(file, { recursive: true });
  for (const text of ['../shared a b core', 'shared a b ../core', 'shared a a b core',
    'shared a b', 'shared a b core\nshared a b core']) {
    put(name, text + '\n');
    assert.equal(run().status, 1, text);
  }
});

test('files mode reports changed ownership and keeps stdout machine readable', t => {
  const { run, put, pack } = fixture(t);
  pack('a', ['rules/shared']);
  pack('b', ['rules/shared']);
  put('.validate-packs-ignore', 'shared core a c # old owner\n');
  const result = run('--files');
  assert.equal(result.status, 0, result.stderr);
  assert.ok(JSON.parse(result.stdout).includes('rules/shared.md'));
  assert.match(result.stderr, /shared: review expired/);
  put('.validate-packs-ignore', 'shared b core a\n');
  assert.equal(run('--files').stderr, '');
  assert.equal(run('--file').status, 2);
  assert.equal(run('--files', '--files').status, 2);
});

for (const path of ['01-example/SKILL.md', '01-example', 'bin/check.mjs']) {
  test('release rejects a linked pack member at ' + path, t => {
    const { root, run } = fixture(t);
    const entry = join(root, path);
    const copy = join(root, 'relocated');
    renameSync(entry, copy);
    symlinkSync(copy, entry, path === '01-example' ? 'dir' : 'file');
    const result = run();
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, /local directory|regular member/);
  });
}

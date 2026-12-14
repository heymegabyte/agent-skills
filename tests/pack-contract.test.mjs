import { strict as assert } from 'node:assert';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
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
  const run = () => spawnSync(process.execPath, ['scripts/validate-packs.mjs'], { cwd: root, encoding: 'utf8' });
  const claims = () => spawnSync('bash', ['bin/check-pack-frontmatter.sh', '--json'], { cwd: root, encoding: 'utf8' });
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

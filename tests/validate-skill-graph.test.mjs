import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'skill-graph-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'bin/lib'), { recursive: true });
  const script = 'bin/validate-skill-graph.mjs';
  for (const file of [script, 'bin/skill-router.py', 'bin/lib/skill_metadata.py', 'bin/lib/pack_contract.py']) {
    copyFileSync(new URL('../' + file, import.meta.url), join(root, file));
  }
  function put(path, source) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), source);
  }
  function pack(name, ...members) {
    put('_packs/' + name + '.yml', 'name: ' + name + '\ndescription: Fixture\nmembers:\n' + members.map(id => '  - ' + id + '\n').join(''));
  }
  pack('core', '01-first', 'rules/a', 'rules/b');
  put('01-first/SKILL.md', '---\npack: core\ndependsOn: [rules/a] # flow\n---\n');
  put('rules/a.md', '---\r\ndependsOn:\r\n  - rules/b\r\n---\r\n');
  put('rules/b.md', '# No metadata\n');
  function run(status) {
    const result = spawnSync(process.execPath, [join(root, script), '--json'], { encoding: 'utf8' });
    assert.equal(result.status, status, result.stderr || result.stdout.slice(0, 400));
    const report = JSON.parse(result.stdout);
    assert.equal(report.status, status ? 'fail' : 'pass');
    return report;
  }
  return { put, pack, run };
}

test('accepts YAML dependencies and preserves path identities and warnings', t => {
  const { put, run } = fixture(t);
  assert.equal(run(0).warnings.length, 3);
  put('rules/b.md', '---\nid: forged\ndependsOn: [rules/missing]\n---\n');
  assert.deepEqual(run(1).errors, [{ code: 'missing-dependency', skill: 'rules/b', dependency: 'rules/missing' }]);
});

test('reports only the closed cycle after a noncyclic prefix', t => {
  const { put, run } = fixture(t);
  put('rules/b.md', '---\ndependsOn: ["rules/a"]\n---\n');
  assert.deepEqual(run(1).errors, [{ code: 'dependency-cycle', chain: ['rules/a', 'rules/b', 'rules/a'] }]);
});

test('rejects scalar dependencies, duplicate keys and malformed packs as structured failures', t => {
  const { put, run } = fixture(t);
  for (const fields of ['dependsOn: rules/a', 'pack: core\npack: core']) {
    put('01-first/SKILL.md', '---\n' + fields + '\n---\n');
    assert.equal(run(1).errors[0].code, 'invalid-input');
  }
  put('01-first/SKILL.md', '# Skill\n');
  put('_packs/core.yml', 'members: [01-first]\n');
  assert.equal(run(1).errors[0].code, 'invalid-input');
});

test('requires the claimed pack and exactly one helper file', t => {
  const { put, pack, run } = fixture(t);
  put('01-first/SKILL.md', '---\npack: other\n---\n');
  pack('other', 'rules/a', 'bin/helper');
  put('bin/helper/nested', '');
  assert.deepEqual(run(1).errors.map(error => error.code), ['unknown-pack-member', 'orphan-skill']);
  put('bin/helper.js', '');
  put('bin/helper.py', '');
  assert.deepEqual(run(1).errors.map(error => error.code), ['ambiguous-pack-member', 'orphan-skill']);
  pack('other', '01-first', 'rules/a');
  assert.equal(run(0).nodes, 3);
});

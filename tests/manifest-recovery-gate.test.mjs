import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

const essentials = [
  'projectsites-cloudflare-first', 'production-observability-default-on', 'ai-agent-security',
  'feature-flags', 'email-deliverability', 'website-page-and-site-gates', 'csp-trusted-types',
];
const modules = ['contact-forms-and-endpoints', 'custom-error-pages', 'pwa-kit'];
const skills = ['07-quality-and-verification', '08-deploy-and-runtime-verification'];
const manifest = 'rules/website-build-manifest.md';
const pack = 'name: website-build\ndescription: Website\nmembers:\n  - rules/website-build-manifest\n  - rules/detail\n';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'manifest recovery '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const put = (path, text) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  for (const path of ['check-manifest-recovery.mjs', 'lib/crosslinks.mjs', 'lib/pack_contract.py', 'lib/skill_metadata.py']) {
    put('bin/' + path, '');
    copyFileSync(join(import.meta.dirname, '../bin', path), join(root, 'bin', path));
  }
  put('_packs/website-build.yml', pack);
  for (const name of [...essentials, 'detail']) put('rules/' + name + '.md', '# Rule');
  for (const name of modules) put('06-build-and-slice-loop/' + name + '.md', '# Module');
  for (const name of skills) put(name + '/SKILL.md', '# Skill');
  const body = [...essentials, ...modules, ...skills].map(name => '[[' + name + ']]').join(' ');
  put(manifest, body + ' `[[detail]]`');
  function run(...args) {
    const result = spawnSync(process.execPath, [join(root, 'bin/check-manifest-recovery.mjs'), ...args],
      { encoding: 'utf8', timeout: 10000 });
    assert.ifError(result.error);
    return result;
  }
  return { root, put, run, body };
}

test('visible bare and inline wiki references recover local documents', t => {
  const { run } = fixture(t);
  const result = run('--ci');
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /12 must-recover \+ 1 pack members.*all referenced/);
});

test('hidden references cannot certify a pack member', t => {
  const { put, run, body } = fixture(t);
  put(manifest, '---\nnote: "[[detail]]"\n---\n' + body + '\n<!-- [[detail]] -->\n~~~\n[[detail]]\n~~~\n\\[[detail]]');
  assert.equal(run().status, 0);
  const result = run('--ci');
  assert.equal(result.status, 1);
  assert.match(result.stderr, /pack-member.*detail/);
});

test('required names cannot hide missing files or redirected skill sources', t => {
  const { root, run } = fixture(t);
  for (const path of ['rules/feature-flags.md', '06-build-and-slice-loop/pwa-kit.md', skills[0] + '/SKILL.md']) {
    rmSync(join(root, path));
  }
  symlinkSync('../rules/detail.md', join(root, skills[0], 'SKILL.md'));
  const result = run('--ci');
  assert.equal(result.status, 1);
  for (const name of ['feature-flags', 'pwa-kit', skills[0]]) assert.ok(result.stderr.includes(name));
});

test('invalid pack declarations never print a passing summary', t => {
  const { put, run } = fixture(t);
  for (const invalid of [pack.split('members:')[0] + 'members: []\n', pack + '  - rules/detail\n',
    pack.replace('  - rules/website-build-manifest\n', '')]) {
    put('_packs/website-build.yml', invalid);
    const result = run('--ci');
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
  }
});

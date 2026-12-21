import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const bin = join(import.meta.dirname, '../bin');
const header = fields => '---\n' + fields + '\n---\n# Rule\n';

function catalog(t, files) {
  const root = mkdtempSync(join(tmpdir(), 'scope audit '));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  mkdirSync(join(root, 'rules'));
  for (const [file, text] of Object.entries(files)) writeFileSync(join(root, 'rules', file), text);
  const run = (...flags) => spawnSync(process.execPath,
    [join(bin, 'audit-path-scope.mjs'), '--root', root, ...flags], { cwd: root, encoding: 'utf8', timeout: 15000 });
  return { root, run };
}

test('mixed wildcard sequences, inline triggers and quoted packs match the router', t => {
  const { root, run } = catalog(t, {
    'stripe.md': header("paths: [src, '*']\npack: 'commerce'\ntriggers: [Invoice, stripe, ' STRIPE ']"),
    'square.md': header("paths:\n  - '*'\ntriggers:\n  - square\n  - refund").replaceAll('\n', '\r\n'),
    'email.md': header('paths: ["*"]\ntriggers: [dkim, email, smtp]'),
    'core.md': header("paths: ['*']\npack: 'core'\ntriggers: [email, smtp]"),
  });
  const result = run('--json', '--ci');
  assert.equal(result.status, 0, result.stderr);
  const { summary, findings } = JSON.parse(result.stdout);
  assert.deepEqual(summary, { universalRules: 4, overScoped: 3 });
  assert.deepEqual(findings.map(row => [row.file, row.pack, row.triggers, row.suggestConcern]), [
    ['rules/email.md', 'unknown', 3, 'concern:email'],
    ['rules/square.md', 'unknown', 2, 'concern:square-payments'],
    ['rules/stripe.md', 'commerce', 2, 'concern:stripe-billing'],
  ]);
  writeFileSync(join(root, 'package.json'), JSON.stringify({ dependencies: { stripe: '1', square: '1', resend: '1' } }));
  const probe = spawnSync('python3', ['-B', '-c', `
import runpy, sys
router = runpy.run_path("skill-router.py")
fp = router["cmd_fingerprint"](sys.argv[1])
for suggestion in sys.argv[2:]:
    if not router["path_match"]([suggestion], fp):
        raise ValueError(suggestion)
`, root, ...findings.map(row => row.suggestConcern)], { cwd: bin, encoding: 'utf8', timeout: 15000 });
  assert.equal(probe.status, 0, probe.stderr);
  assert.match(run().stdout, /rules\/stripe.md/);
});

test('ignore comments, nested metadata, repeated phrases and partial keyword matches', t => {
  const { run } = catalog(t, {
    'note.md': header('paths: [src]\ntriggers: [email, smtp]\nextra:\n  - "*"'),
    'other.md': header('extra:\n  paths: ["*"]\ntriggers: [email, smtp]'),
    'body.md': '# Rule\npaths: ["*"]',
    'author.md': header('paths: ["*"]\ntriggers: [storage, setup] # login'),
    'auth.md': header('paths: ["*"]\ntriggers: [sign-in-with-email]'),
    'checkout.md': header('paths: ["*"]\ntriggers: [stripe, square]'),
  });
  assert.deepEqual(JSON.parse(run('--json').stdout), { summary: { universalRules: 3, overScoped: 0 }, findings: [] });
});

test('invalid, empty or redirected catalogs fail without partial results', t => {
  const linked = catalog(t, {});
  symlinkSync('../other.md', join(linked.root, 'rules/linked.md'));
  writeFileSync(join(linked.root, 'other.md'), header('paths: ["*"]'));
  for (const { run } of [linked, catalog(t, {}), ...['paths: bad', 'paths: []\npaths: []', 'triggers: [null]']
    .map(fields => catalog(t, { 'ok.md': header('paths: []'), 'bad.md': header(fields) }))]) {
    const result = run('--json');
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.ok(result.stderr);
  }
});

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, posix } from 'node:path';
import test from 'node:test';
import { releaseSources, verifyJsrCatalog } from '../bin/lib/package-inventory.mjs';

const source = join(import.meta.dirname, '..');
const checker = join(source, 'bin/check-reference-pointers.mjs');
const read = name => JSON.parse(readFileSync(join(source, name), 'utf8'));
const npm = read('package.json');
const jsr = read('jsr.json');

test('both release lists include local documents with digits and omit operator-only notes', () => {
  const examples = ['reference/oauth2-provider-discipline.md', 'reference/e2e-tdd-organization.md',
    'reference/requirement-ledger.md'];
  for (const file of examples) assert.ok(npm.files.includes(file), file);
  verifyJsrCatalog(jsr, npm, examples);
  const selected = releaseSources(source, npm.files);
  for (const file of ['reference/litellm-gateway.md', 'reference/refund-automation.md']) {
    assert.ok(!selected.has(file));
    assert.ok(!jsr.publish.include.some(pattern => posix.matchesGlob(file, pattern)));
  }
});

test('local-only mode separates remote links from required local documents', t => {
  const root = mkdtempSync(join(tmpdir(), 'installed reference # '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'rules'));
  mkdirSync(join(root, 'reference'));
  writeFileSync(join(root, 'rules/local.md'), [
    'See `reference/oauth2.md` and [another guide](../reference/guide%202.md#example).',
    '[history](https://github.com/heymegabyte/agent-skills/blob/main/reference/old.md)',
  ].join('\n'));
  writeFileSync(join(root, 'reference/oauth2.md'), 'one');
  writeFileSync(join(root, 'reference/guide 2.md'), 'two');
  function run(...options) {
    const result = spawnSync(process.execPath, [checker, '--root', root, '--ci', ...options], {
      cwd: root, encoding: 'utf8', timeout: 10000,
    });
    assert.ifError(result.error);
    return result;
  }
  assert.equal(run().status, 1);
  assert.equal(run('--local-only').status, 0);
  rmSync(join(root, 'reference/oauth2.md'));
  const missing = run('--local-only');
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /oauth2\.md/);
  assert.doesNotMatch(missing.stderr, /old\.md/);
});

test('inventory comes from actual local pointers and catches missing JSR entries', async () => {
  const { requiredReferences } = await import('../bin/check-reference-pointers.mjs');
  const guides = requiredReferences(source);
  assert.ok(guides.includes('reference/requirement-ledger.md'));
  assert.ok(!guides.includes('reference/refund-automation.md'));
  verifyJsrCatalog(jsr, npm, guides);
  const selected = releaseSources(source, npm.files);
  for (const guide of guides) {
    assert.ok(selected.has(guide), guide);
    const publish = { ...jsr.publish, include: jsr.publish.include.filter(path => path !== guide) };
    assert.throws(() => verifyJsrCatalog({ ...jsr, publish }, npm, guides),
      error => error.message.includes(guide), guide);
  }
});

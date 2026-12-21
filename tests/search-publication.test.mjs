import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../bin/publish-agent-skills-to-ai-search.mjs', import.meta.url));
const mock = String.raw`
import { writeFileSync } from 'node:fs';
let calls = 0;
globalThis.fetch = async (url, init) => {
  const file = init.body.get('file');
  console.error('CALL', url, file.name, await file.text(), init.redirect, init.signal instanceof AbortSignal);
  const result = { id: 'item', key: file.name, status: 'queued', source_id: 'builtin' };
  const mode = process.env.MODE;
  calls++;
  if (mode === 'snapshot' && calls === 1) writeFileSync('rules/z.md', 'changed');
  if (mode === 'partial' && calls === 2) return new Response('secret-body', { status: 409 });
  if (mode === 'malformed') return new Response('secret-body');
  if (mode === 'timeout') throw new Error('secret-body');
  if (mode === 'namespace') result.namespace = 'other';
  if (mode === 'deleting') result.next_action = 'DELETE';
  if (mode === 'no-id') result.id = '';
  if (mode === 'wrong') result.key = 'another';
  if (mode === 'failure') result.status = 'error';
  if (mode === 'external') result.source_id = 'r2:other';
  return Response.json({ success: mode !== 'false', result });
};
`;

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'publication-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'rules'));
  writeFileSync(join(root, 'README.md'), 'first');
  writeFileSync(join(root, 'rules/z.md'), 'last');
  function run(mode, ...args) {
    const apply = mode !== 'dry';
    const result = spawnSync(process.execPath, [
      '--import', 'data:text/javascript,' + encodeURIComponent(mock), script,
      ...(apply ? ['--apply'] : []), ...args,
    ], {
      cwd: root, encoding: 'utf8', timeout: 6000,
      env: { PATH: process.env.PATH, MODE: mode, ...(apply && mode !== 'missing' ? {
        CF_ACCOUNT_ID: 'a'.repeat(32), CF_API_TOKEN: 'secret-token',
      } : {}) },
    });
    assert.ifError(result.error);
    assert.doesNotMatch(result.stderr + result.stdout, /secret-token|secret-body/);
    return result;
  }
  return Object.assign(run, { root });
}

test('preview is credential-free and sorted', t => {
  const r = fixture(t)('dry');
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout).files, ['README.md', 'rules/z.md']);
  assert.equal(r.stderr, '');
});

test('uses a validated snapshot and counts queued receipts', t => {
  const r = fixture(t)('snapshot', '--instance=my_docs', '--namespace=my-team');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout).uploaded, 2);
  assert.match(r.stderr, /my-team\/instances\/my_docs\/items rules__z.md last error true/);
});

for (const mode of ['namespace', 'deleting', 'no-id', 'wrong', 'failure', 'external', 'false', 'malformed', 'timeout', 'partial']) {
  test('stops after unconfirmed upload: ' + mode, t => {
    const r = fixture(t)(mode);
    assert.equal(r.status, 1);
    assert.equal(r.stdout, '');
    assert.match(r.stderr, mode === 'partial' ? /confirmed=1/ : /confirmed=0/);
    assert.equal(r.stderr.match(/CALL /g)?.length, mode === 'partial' ? 2 : 1);
  });
}

for (const args of [['--instance=../bad'], ['--namespace=-bad'], ['--root='], ['--aply'], ['--instance=a', '--instance=b']]) {
  test('rejects invalid options before upload ' + args.join(' '), t => {
    const r = fixture(t)('apply', ...args);
    assert.equal(r.status, 1);
    assert.doesNotMatch(r.stderr, /CALL /);
  });
}

for (const [name, prepare] of Object.entries({
  link: root => symlinkSync('../README.md', join(root, 'rules/link.md')),
  folder: root => symlinkSync('rules', join(root, 'commands')),
  missing: root => mkdirSync(join(root, '01-test')),
  collision: root => {
    mkdirSync(join(root, 'rules/a'));
    writeFileSync(join(root, 'rules/a/b.md'), 'one');
    writeFileSync(join(root, 'rules/a__b.md'), 'two');
  },
  long: root => writeFileSync(join(root, 'rules', 'a'.repeat(120) + '.md'), 'long'),
  bytes: root => writeFileSync(join(root, 'rules/bad.md'), Buffer.from([255])),
  large: root => writeFileSync(join(root, 'rules/big.md'), Buffer.alloc(10 * 1024 * 1024 + 1)),
})) {
  test('preflight stops before first upload: ' + name, t => {
    const run = fixture(t);
    prepare(run.root);
    const r = run('apply');
    assert.equal(r.status, 1);
    assert.doesNotMatch(r.stderr, /CALL /);
  });
}

test('apply requires credentials before publication', t => {
  const r = fixture(t)('missing');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /account ID/);
  assert.doesNotMatch(r.stderr, /CALL /);
});

test('includes only selected Markdown and numbered manifests', t => {
  const run = fixture(t);
  mkdirSync(join(run.root, '01-example'));
  mkdirSync(join(run.root, 'commands'));
  for (const name of ['01-example/SKILL.md', '01-example/other.md', 'commands/run.md', 'rules/config.json']) {
    writeFileSync(join(run.root, name), 'example');
  }
  assert.deepEqual(JSON.parse(run('dry').stdout).files, [
    '01-example/SKILL.md', 'README.md', 'commands/run.md', 'rules/z.md',
  ]);
});

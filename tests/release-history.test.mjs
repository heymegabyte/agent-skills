import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const guide = readFileSync(
  new URL('../08-deploy-and-runtime-verification/changelog-and-releases.md', import.meta.url),
  'utf8',
);
const source = guide.split('```js\n')[1]?.split('\n```')[0];
assert.ok(source, 'missing executable release plan');
const { draft } = await import('data:text/javascript,' + encodeURIComponent(source));
const id = (n) => n.toString(16).padStart(40, '0');
const log = (...messages) => messages.map((message, i) => id(i) + '\0' + message + '\n\0').join('');

test('classifies scoped and emoji headers, distinct identities and both footer spellings once', () => {
  const plan = draft(
    '2.4.8',
    log(
      '✨ feat(ui): new route',
      ':bug: fix(api): fix status',
      'perf: cache reads',
      'feat(core)!: replace API',
      'docs: explain removal\n\nBREAKING CHANGE: removed endpoint',
      '🐛 fix: rename field\r\n\r\nRefs: #11\r\nBREAKING-CHANGE: update clients',
      'chore: refresh tooling',
    ),
  );
  assert.equal(plan.next, '3.0.0');
  assert.deepEqual(
    plan.entries.map((x) => x.group),
    ['new', 'fixed', 'improved', 'breaking', 'breaking', 'breaking', 'internal'],
  );
  assert.deepEqual(
    plan.entries.map((x) => x.sha),
    Array.from({ length: 7 }, (_, i) => id(i)),
  );
  assert.equal(plan.entries[0].description, 'new route');
});

test('a single feature dominates fixes, ordinary body text does not indicate a breaking footer', () => {
  assert.equal(draft('1.2.3', log('fix: typo', 'feat: add search')).next, '1.3.0');
  assert.equal(
    draft('1.2.3', log('perf: cache\n\nDocument BREAKING CHANGE: syntax')).next,
    '1.2.4',
  );
  assert.equal(draft('1.2.3', log('docs: edit')).next, null);
  assert.equal(draft('1.2.3', '').next, null);
});

test('unrecognized history requires review even alongside known changes', () => {
  for (const subject of ['Merge branch release', 'revert: release', 'feat:  ', 'newtype: test']) {
    const plan = draft('1.2.3', log('fix: valid', subject));
    assert.equal(plan.next, null);
    assert.equal(plan.entries[1].group, 'review');
    assert.equal(plan.entries[1].sha, id(1));
  }
});

test('rejects unsupported versions, duplicate identities and truncated records', () => {
  const one = log('fix: valid');
  for (const version of ['0.2.1', '1.2.3-rc.1', '1.02.3', 'v1.2.3', '1.2.3+build']) {
    assert.throws(() => draft(version, one));
  }
  for (const data of [one + one, one.slice(0, -1), one + 'tail\0', 'bad\0fix: valid\0']) {
    assert.throws(() => draft('1.2.3', data));
  }
  const long = 'a'.repeat(64);
  assert.equal(draft('1.2.3', long + '\0fix: ok\0').entries[0].sha, long);
});

test('release history uses original messages in the selected checkout', async (t) => {
  const { execFileSync } = await import('node:child_process');
  const { mkdtempSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const cwd = mkdtempSync(join(tmpdir(), 'release-history-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const env = { HOME: cwd, PATH: process.env.PATH, GIT_CONFIG_NOSYSTEM: '1' };
  const git = (...args) =>
    execFileSync('git', args, { cwd, env, encoding: 'utf8', stdio: 'pipe' }).trim();
  git('init', '-q');
  git('config', 'user.name', 'Fixture');
  git('config', 'user.email', 'fixture@example.org');
  git('commit', '--allow-empty', '-qm', 'chore: base');
  git('tag', '-a', 'v1.2.3', '-m', 'previous');
  git('commit', '--allow-empty', '-qm', 'fix: original');
  const candidate = git('rev-parse', 'HEAD');
  const script = guide.split('```bash\n')[1].split('\n```')[0];
  const run = (extra = {}) =>
    execFileSync('bash', ['-c', script], {
      cwd,
      env: { ...env, BASE_TAG: 'v1.2.3', CANDIDATE: candidate, ...extra },
      stdio: 'pipe',
    });
  const original = run();
  assert.equal(original.toString(), candidate + '\0fix: original\n\0');
  assert.equal(draft('1.2.3', original.toString()).next, '1.2.4');
  await t.test('foreign repository settings', () => {
    const foreign = join(cwd, 'other');
    git('init', '-q', foreign);
    assert.deepEqual(run({ GIT_DIR: join(foreign, '.git'), GIT_WORK_TREE: foreign }), original);
  });
  await t.test('local replacement message', () => {
    git('commit', '--amend', '--allow-empty', '-qm', 'feat!: substitute');
    git('replace', candidate, 'HEAD');
    assert.equal(git('log', '-1', '--format=%s', candidate), 'feat!: substitute');
    assert.deepEqual(run(), original);
  });
});

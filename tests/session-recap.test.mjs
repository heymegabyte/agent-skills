import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../bin/session-recap.sh', import.meta.url));
function fixture(t, body) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'recap "sample" ')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const cwd = join(root, 'nested');
  mkdirSync(cwd);
  writeFileSync(join(root, 'CHANGELOG.md'), body);
  const env = { ...process.env };
  for (const key of Object.keys(env)) {
    if (key.startsWith('GIT_') || key === 'CHANGELOG' || key === 'SKILLS_ROOT') delete env[key];
  }
  execFileSync('git', ['init', '-q', root], { env });
  function run(...args) {
    return spawnSync('bash', [cli, ...args], { cwd, env, encoding: 'utf8' });
  }
  function json(...args) {
    const result = run('--json', ...args);
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout);
  }
  return { root, env, run, json };
}

test('nested invocation, dated unreleased heading and plain summaries', t => {
  const { root, json, run } = fixture(t, '## [Unreleased] — 2026-06-18 — Latest — extra\nOne\n## 2026-05-01 — Plain title\nTwo\n');
  const result = json();
  assert.equal(result.meta.repo, root);
  assert.equal(result.meta.git_sha, 'unknown');
  assert.equal(result.total, 2);
  assert.equal(result.entries[0].summary, 'Latest — extra');
  assert.equal(result.entries[1].summary, 'Plain title');
  assert.equal(json('2026-06').total, 1);
  assert.equal(json('2026-05-01').total, 1);
  assert.equal(json('0').total, 0);
  assert.match(run('1').stdout, /Latest — extra/);
  assert.doesNotMatch(run('1').stdout, /Plain title/);
});

test('override preserves JSON text and ignores fenced headings and unrelated sections', t => {
  const { root, env, json } = fixture(t, '');
  const title = 'A "quote" — C:\\tmp\\x 🧭';
  const body = ['日本語', '2. number', 'Test\twith\bcontrols\f', '* item', 'fifth'];
  env.CHANGELOG = '../alternate.md';
  writeFileSync(join(root, 'alternate.md'), [
    '## 2024-02-29 — pass-3 — ' + title, ...body, 'sixth', '~~~md', '## 2024-02-29 — false', '~~~',
    '## 2024-02-29 — pass-2 — short', 'only', '## Notes', 'other', '````', '## 2024-02-29 — false', '```', '````',
  ].join('\r\n'));
  const result = json('2024-02-29');
  assert.equal(result.total, 2);
  assert.equal(result.entries[0].summary, title);
  assert.deepEqual(result.entries[0].body_preview, body);
  assert.deepEqual(result.entries[1].body_preview, ['only']);
});

test('today uses UTC and bad filters fail without partial output', t => {
  const today = new Date().toISOString().slice(0, 10);
  const { run, json } = fixture(t, '## ' + today + ' — pass-1 — recent\n');
  assert.equal(json('today').total, 1);
  for (const args of [['2025-02-29'], ['2026-13'], ['-2'], ['2026-0'], ['1', '2'], ['--typo']]) {
    const result = run(...args, '--json');
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
  }
});

test('shared JSON encoder round-trips every non-NUL C0 character', () => {
  const value = Array.from({ length: 31 }, (_, i) => String.fromCharCode(i + 1)).join('') + '"\\Ω';
  const lib = fileURLToPath(new URL('../bin/lib/emit-json.sh', import.meta.url));
  const output = execFileSync('bash', ['-c', '. "$1"; emit_kv_string data "$2"', 'test', lib, value]);
  assert.equal(JSON.parse('{' + output + '}').data, value);
});

test('model guide flags the API identifier independently of the ChatGPT retirement', t => {
  const { root } = fixture(t, '');
  const source = fileURLToPath(new URL('../bin/', import.meta.url));
  mkdirSync(join(root, 'bin/lib'), { recursive: true });
  for (const file of ['check-deprecated-models.sh', 'lib/emit-json.sh']) {
    copyFileSync(join(source, file), join(root, 'bin', file));
  }
  writeFileSync(join(root, 'README.md'), 'Use gpt-4o\nUse gpt-4o-mini\nUse claude-3-5-haiku-20241022\n');
  const result = spawnSync('bash', ['bin/check-deprecated-models.sh', '--json'], { cwd: root, encoding: 'utf8' });
  assert.equal(result.status, 1);
  const hits = JSON.parse(result.stdout).hits;
  assert.deepEqual(hits.map(hit => hit.location), ['README.md:1', 'README.md:3']);
  assert.equal(hits[0].deprecation_date, '2026-10-14');
});

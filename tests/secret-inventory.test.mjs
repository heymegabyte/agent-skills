import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../scripts/discover-secrets.sh', import.meta.url));

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'inventory test '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const cwd = join(root, 'project', 'work');
  const home = join(root, 'home');
  const config = join(home, '.config', 'emdash');
  for (const dir of [cwd, config]) mkdirSync(dir, { recursive: true });
  const log = join(root, 'calls');
  writeFileSync(
    join(root, 'get-secret'),
    `#!/bin/sh
[ -z "$CLOUDFLARE_API_KEY$CF_API_KEY" ] || printf 'legacy inherited' >> "$CALLS"
printf '%s\\n' "$1" >> "$CALLS"
printf 'SENTINEL'
printf 'SENTINEL' >&2
[ "$1" = "HELPER_KEY" ]
`,
    { mode: 0o700 },
  );
  const env = { HOME: home, PATH: root + ':/usr/bin:/bin', CALLS: log };
  const run = (args, extra = {}, shell = [script]) => {
    const result = spawnSync('/bin/bash', [...shell, ...args], {
      cwd,
      env: { ...env, ...extra },
      encoding: 'utf8',
      timeout: 5000,
    });
    assert.ifError(result.error);
    assert.doesNotMatch(result.stdout + result.stderr, /SENTINEL/);
    return [result.status, result.stdout.trim(), result.stderr.trim()];
  };
  const check = (key, extra) => run(['--check', key], extra);
  return { root, cwd, home, config, log, run, check };
}

test('malformed requests and help perform no lookup', (t) => {
  const { run, log } = fixture(t);
  for (const args of [
    ['--check'],
    ['--check', ''],
    ['--check', 'NAME', 'extra'],
    ['--other'],
    ['--check', 'X.Y'],
    ['--check', '../name'],
    ['--check', '9KEY'],
    ['--check', 'A\nB'],
    ['--check', '-v'],
  ]) {
    const [code, out] = run(args);
    assert.equal(code, 2);
    assert.equal(out, '');
  }
  assert.equal(run(['--help'])[0], 0);
  assert.equal(run(['--check', 'NAME'], { HOME: '' })[0], 2);
  assert.equal(existsSync(log), false);
});

test('sourcing returns to the caller without changing shell options or doing work', (t) => {
  const { run, log } = fixture(t);
  const [code, out] = run([script], {}, [
    '-c',
    'before=$-; . "$1"; rc=$?; [ "$before" = "$-" ] && printf "returned-%s" "$rc"',
    'caller',
  ]);
  assert.deepEqual([code, out], [0, 'returned-2']);
  assert.equal(existsSync(log), false);
});

test('check mode suppresses both helper channels and treats file contents as data', (t) => {
  const { check, cwd, config, log } = fixture(t);
  writeFileSync(
    join(cwd, '.env.local'),
    'HELPER_KEY=SENTINEL\nLOCAL_KEY=$(touch ran)\nOTHER_LOCAL_KEY=SENTINEL\n',
  );
  writeFileSync(join(config, 'local-key'), 'SENTINEL');
  writeFileSync(join(config, 'file-key'), 'SENTINEL');
  assert.deepEqual(check('HELPER_KEY'), [0, 'found:chezmoi', '']);
  assert.deepEqual(check('LOCAL_KEY'), [0, 'found:env-local', '']);
  assert.deepEqual(check('FILE_KEY'), [0, 'found:emdash-config', '']);
  assert.deepEqual(check('KEY'), [1, 'not-found', '']);
  assert.equal(existsSync(join(cwd, 'ran')), false);
  assert.equal(readFileSync(log, 'utf8'), 'HELPER_KEY\nLOCAL_KEY\nFILE_KEY\nKEY\n');
});

test('only the first eligible env file participates and links are skipped', (t) => {
  const { home, cwd, config, check } = fixture(t);
  const parent = join(cwd, '..', '.env.local');
  const fallback = join(home, 'explicit file');
  writeFileSync(parent, 'PARENT=SENTINEL\n');
  writeFileSync(fallback, 'EXPLICIT=SENTINEL\n');
  writeFileSync(join(cwd, '.env.local'), 'LOCAL=SENTINEL\n');
  const extra = { CLAUDE_ENV_FILE: fallback };
  assert.equal(check('PARENT', extra)[0], 1);
  rmSync(join(cwd, '.env.local'));
  symlinkSync(fallback, join(cwd, '.env.local'));
  symlinkSync(fallback, join(config, 'LINKED'));
  assert.equal(check('LINKED', extra)[0], 1);
  assert.equal(check('PARENT', extra)[0], 0);
  assert.equal(check('EXPLICIT', extra)[0], 1);
  rmSync(parent);
  assert.equal(check('EXPLICIT', extra)[0], 0);
});

test('priority report uses fixed labels without evaluating values', (t) => {
  const { run, cwd } = fixture(t);
  writeFileSync(join(cwd, '.env.local'), 'GITHUB_TOKEN=SENTINEL\nUNLISTED=SENTINEL\n');
  const [code, out, err] = run([]);
  assert.equal(code, 0);
  assert.match(out, /GITHUB_TOKEN \(env-local\)/);
  assert.doesNotMatch(out, /UNLISTED/);
  assert.equal(err, '');
});

test('presence checks are literal declaration hints and never parse shell syntax', (t) => {
  const { cwd, check, run, log } = fixture(t);
  const env = { CLAUDE_ENV_FILE: '-explicit' };
  writeFileSync(
    join(cwd, '-explicit'),
    '_EMPTY=\nexport EXPORTED=SENTINEL\n# COMMENTED=SENTINEL\nEXACT=SENTINEL',
  );
  assert.equal(check('_EMPTY', env)[0], 0);
  assert.equal(check('EXPORTED', env)[0], 1);
  assert.equal(check('COMMENTED', env)[0], 1);
  assert.deepEqual(check('EXACT', env), [0, 'found:env-local', '']);
  const prior = readFileSync(log, 'utf8');
  for (const HOME of ['/', 'relative', undefined])
    assert.equal(run(['--check', 'NAME'], { HOME })[0], 2);
  assert.equal(readFileSync(log, 'utf8'), prior);
});

test('quarantined keys are absent from reports and never requested from the helper', (t) => {
  const { check, run, cwd, log } = fixture(t);
  writeFileSync(join(cwd, '.env.local'), 'CLOUDFLARE_API_KEY=SENTINEL\nCF_API_KEY=SENTINEL\n');
  for (const name of ['CLOUDFLARE_API_KEY', 'CF_API_KEY', 'cloudflare_api_key']) {
    assert.equal(check(name)[0], 1);
  }
  assert.equal(existsSync(log), false);
  const [code, report] = run([], { CLOUDFLARE_API_KEY: 'SENTINEL', CF_API_KEY: 'SENTINEL' });
  assert.equal(code, 0);
  assert.match(report, /CLOUDFLARE_API_TOKEN/);
  assert.doesNotMatch(report + readFileSync(log, 'utf8'), /CLOUDFLARE_API_KEY|CF_API_KEY|legacy inherited/i);
});

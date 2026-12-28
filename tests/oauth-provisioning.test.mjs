import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const helper = join(import.meta.dirname, '../bin/provision-oauth.sh');
function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'oauth check '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  symlinkSync(process.execPath, join(dir, 'node'));
  const tool = (name, code) => writeFileSync(join(dir, name), '#!/bin/bash\nset -eu\n' + code, { mode: 0o700 });
  writeFileSync(join(dir, 'wrangler.toml'), '# pattern = "ignored.example/*"\nname = "demo"\nAPP_URL = "https://demo.example"\n');
  tool('curl', `
url="\${!#}"
case "$url" in
  https://demo.example/api/auth/google*) provider=google; loc=https://accounts.google.com/o/oauth2/v2/auth ;;
  https://demo.example/api/auth/github*) provider=github; loc=https://github.com/login/oauth/authorize ;;
  *) exit 9 ;;
esac
printf 'probe %s\\n' "$provider" >> calls
[ "$MODE" != timeout ] || exit 28
case "$MODE" in
  wrong) loc=https://github.com/login/oauth/authorize ;;
  lookalike) loc=https://accounts.google.com.invalid/o/oauth2/v2/auth ;;
  path) loc=https://accounts.google.com/unrelated ;;
  local) loc=https://demo.example/failure ;;
esac
params="client_id=fixture&state=private-marker&redirect_uri=https%3A%2F%2Fdemo.example%2Fapi%2Fauth%2F$provider%2Fcallback"
case "$MODE" in
  missing) params=state=private-marker ;;
  blank) params=client_id=%20 ;;
  control) params="\${params/fixture/fixture%00}" ;;
  malformed) params="\${params/fixture/fixture%FF}" ;;
  duplicate) params="$params&client%5Fid=another" ;;
  stale-id) params="\${params/fixture/other}" ;;
  error) params="$params&error=denied" ;;
  fragment) params="$params#extra" ;;
  callback) params="$params.invalid" ;;
  omitted) params=client_id=fixture ;;
  github-default) [ "$provider" != github ] || params=client_id=fixture ;;
  encoded) params="\${params/fixture/fixt%75re}" ;;
esac
loc="$loc?$params"
case "$*" in
  *http_code*) printf '%s %s' "$STATUS" "$loc" ;;
  *) printf 'HTTP/1.1 %s Found\\r\\nLocation: %s\\r\\n' "$STATUS" "$loc" ;;
esac`);
  tool('broker', `
case "\${!#}" in
  GOOGLE_OAUTH_CLIENT_ID) printf fixture ;;
  GOOGLE_OAUTH_CLIENT_SECRET) [ "$MODE" = empty ] || printf private-marker ;;
  GITHUB_OAUTH_CLIENT_*) [ "$MODE" = partial ] || exit 1; printf fixture ;;
  *) exit 1 ;;
esac`);
  tool('npx', `
[ "$1 $2 $3" = 'wrangler secret put' ]
value=$(cat)
printf 'put %s %s\\n' "$4" "\${CLOUDFLARE_API_TOKEN:-login}" >> calls
if [ "$4" = GOOGLE_CLIENT_SECRET ]; then [ "$value" = private-marker ]; fi
[ "$MODE:$4" != partial:GITHUB_CLIENT_SECRET ]`);
  tool('infisical', `
case "$*" in *private-marker*) exit 3 ;; esac
[ "$MODE" != denied ] || exit 4
if [ "$2" = get ]; then
  case "$3" in
    GOOGLE_OAUTH_CLIENT_ID) printf fixture ;;
    GOOGLE_OAUTH_CLIENT_SECRET)
      [ "$MODE" != partial-read ] || exit 1
      if [ "$MODE" = stale ]; then printf stale; else printf private-marker; fi ;;
    *) exit 5 ;;
  esac
  printf 'read %s\\n' "$3" >> calls
  exit 0
fi
[ "$1 $2 $3 $4" = 'secrets set --file /dev/stdin' ]
[ "$(cat)" = 'GOOGLE_OAUTH_CLIENT_ID=fixture
GOOGLE_OAUTH_CLIENT_SECRET=private-marker' ]
printf 'persist\\n' >> calls`);
  return (args, mode = 'ok', status = 302) => {
    writeFileSync(join(dir, 'calls'), '');
    const run = spawnSync('/bin/bash', [helper, ...args], {
      cwd: dir, encoding: 'utf8', input: 'private-marker\n', timeout: 10000,
      env: { HOME: dir, TMPDIR: dir, PATH: dir + ':/usr/bin:/bin', GET_SECRET: join(dir, 'broker'),
        CLOUDFLARE_API_TOKEN: 'scoped', MODE: mode, STATUS: String(status) },
    });
    assert.deepEqual(readdirSync(dir).filter(name => name.startsWith('oauth.')), []);
    assert.doesNotMatch(run.stdout + run.stderr, /private-marker/);
    return { ...run, calls: readFileSync(join(dir, 'calls'), 'utf8').trim().split('\n') };
  };
}

test('verify checks status, provider, origin and path without exposing redirect state', t => {
  const run = fixture(t);
  const ok = run(['verify']);
  assert.equal(ok.status, 0, ok.stderr);
  assert.deepEqual(ok.calls, ['probe google', 'probe github']);
  for (const [mode, code] of [['ok', 200], ['ok', 301], ['wrong'], ['lookalike'], ['path'], ['local'], ['timeout']]) {
    assert.equal(run(['verify'], mode, code).status, 1, mode);
  }
});

test('wire never hides a failed probe or replays partial writes with another identity', t => {
  const run = fixture(t);
  const good = run(['wire']);
  assert.equal(good.status, 0, good.stderr);
  assert.deepEqual(good.calls, ['put GOOGLE_CLIENT_ID scoped', 'put GOOGLE_CLIENT_SECRET scoped', 'probe google']);
  assert.equal(run(['wire'], 'wrong').status, 1);
  const empty = run(['wire'], 'empty');
  assert.equal(empty.status, 1);
  assert.deepEqual(empty.calls, ['']);
  const partial = run(['wire'], 'partial');
  assert.equal(partial.status, 1);
  assert.deepEqual(partial.calls, [...good.calls.slice(0, 2), 'put GITHUB_CLIENT_ID scoped', 'put GITHUB_CLIENT_SECRET scoped']);
});

test('set accepts private stdin, checks both shared values and uses only the selected provider', t => {
  const run = fixture(t);
  const args = ['set', 'google', '--id', 'fixture', '--secret-stdin', '--shared', '--wrangler-login'];
  const result = run(args);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.calls, ['persist', 'read GOOGLE_OAUTH_CLIENT_ID', 'read GOOGLE_OAUTH_CLIENT_SECRET', 'put GOOGLE_CLIENT_ID login', 'put GOOGLE_CLIENT_SECRET login', 'probe google']);
  assert.deepEqual(run([...args, '--secret', 'other']).calls, ['']);
  assert.deepEqual(run([...args, '--unknown']).calls, ['']);
  for (const mode of ['partial-read', 'stale']) {
    const failed = run(args, mode);
    assert.equal(failed.status, 1);
    assert.ok(failed.calls.includes('persist') && !failed.calls.some(line => line.startsWith('put ')));
  }
  assert.deepEqual(run(args.map(arg => arg === 'fixture' ? 'fixture\nOTHER=value' : arg)).calls, ['']);
  const denied = run(args, 'denied');
  assert.equal(denied.status, 1);
  assert.deepEqual(denied.calls, ['']);
});

test('authorization queries require an unambiguous client and a matching callback', t => {
  const run = fixture(t);
  for (const mode of ['missing', 'blank', 'control', 'malformed', 'duplicate', 'error', 'fragment', 'callback', 'omitted']) {
    assert.equal(run(['verify'], mode).status, 1, mode);
  }
  assert.equal(run(['verify'], 'github-default').status, 0);
  for (const args of [['wire'], ['set', 'google', '--id', 'fixture', '--secret-stdin']]) {
    assert.equal(run(args, 'encoded').status, 0);
    const stale = run(args, 'stale-id');
    assert.equal(stale.status, 1);
    assert.deepEqual(stale.calls, ['put GOOGLE_CLIENT_ID scoped', 'put GOOGLE_CLIENT_SECRET scoped', 'probe google']);
  }
});

test('invalid hosts and command-line secrets stop before any Worker write', t => {
  const run = fixture(t);
  for (const host of ['demo..example', 'demo.-test', 'test-.example', 'a'.repeat(64) + '.example']) {
    const result = run(['wire', '--domain', host]);
    assert.equal(result.status, 1);
    assert.deepEqual(result.calls, ['']);
  }
  const result = run(['set', 'google', '--id', 'fixture', '--secret', 'private-marker']);
  assert.equal(result.status, 1);
  assert.deepEqual(result.calls, ['']);
});

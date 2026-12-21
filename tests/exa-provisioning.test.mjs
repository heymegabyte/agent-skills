import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const helper = fileURLToPath(new URL('../bin/provision-exa.sh', import.meta.url));
const key = 'synthetic-private-marker';
function fixture(t) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'exa fixture ')));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const project = join(dir, 'worker project');
  mkdirSync(project);
  writeFileSync(join(project, 'wrangler.jsonc'), '{}');
  const tool = (name, body) => writeFileSync(join(dir, name), `#!/bin/bash
set -eu
case "$*" in *private-marker*) printf 'argument leak\\n' >> "$HOME/calls" ;; esac
if [[ -n \${EXA_SEARCH_API_KEY:-} ]]; then printf 'inherited key\\n' >> "$HOME/calls"; fi
printf 'synthetic-private-marker' >&2
${body}
`, { mode: 0o700 });
  tool('curl', `
printf 'search\\n' >> "$HOME/calls"
[[ "$1" = -q && "$*" = *'--header @-'* && "$*" = *'https://api.exa.ai/search'* ]]
[[ "$(cat)" = "x-api-key: synthetic-private-marker" ]]
printf '%s' "$STATUS"
exit "$CURL_EXIT"`);
  tool('broker', `
printf 'get %s\\n' "$1" >> "$HOME/calls"
if [[ "$1" = "$BROKER_NAME" ]]; then printf synthetic-private-marker; exit "$BROKER_EXIT"; fi
exit 1`);
  tool('infisical', `
printf 'vault %s\\n' "$*" >> "$HOME/calls"
if [[ "$2" = get ]]; then
  if [[ "$MODE" = stale ]]; then printf other; else printf synthetic-private-marker; fi
  if [[ "$MODE" = read-error ]]; then exit 1; fi
else
  [[ "$3 $4" = "--file /dev/stdin" && "$(cat)" = EXA_SEARCH_API_KEY=synthetic-private-marker ]]
  [[ "$MODE" != write-error ]]
fi`);
  tool('wrangler', `
printf 'put %s %s %s\\n' "$PWD" "$*" "\${CLOUDFLARE_API_TOKEN:-\${CF_API_TOKEN:-login}}" >> "$HOME/calls"
[[ "$(cat)" = synthetic-private-marker && "$MODE" != uncertain ]]`);
  tool('npx', 'shift; exec wrangler "$@"');
  return (args, overrides = {}) => {
    writeFileSync(join(dir, 'calls'), '');
    const env = {
      HOME: dir, PATH: dir + ':/usr/bin:/bin', GET_SECRET: join(dir, 'broker'),
      STATUS: '200', CURL_EXIT: '0', MODE: 'ok', BROKER_NAME: '', BROKER_EXIT: '0',
      CLOUDFLARE_API_TOKEN: 'scoped', CF_API_TOKEN: 'legacy', EXA_SEARCH_API_KEY: key, ...overrides,
    };
    const result = spawnSync(process.env.EXA_TEST_BASH || '/bin/bash', ['-x', helper, ...args], {
      cwd: project, encoding: 'utf8', env, timeout: 5000, input: '',
    });
    assert.ifError(result.error);
    const calls = readFileSync(join(dir, 'calls'), 'utf8').trim().split('\n').filter(Boolean);
    assert.doesNotMatch(result.stdout + result.stderr + calls.join('\n'), /private-marker|argument leak|inherited key/);
    assert.equal(result.stdout, '');
    return { ...result, calls, project };
  };
}

test('Exa CLI validates command, flags and target before provider access', t => {
  const run = fixture(t);
  for (const args of [[], ['bad'], ['verify', '--name', 'OTHER_KEY'], ['verify', '--binding', 'OTHER'], ['wire', '--typo'], ['wire', '--name'], ['wire', '--name', '-x'],
    ['wire', '--dir', '..'], ['verify', '--worker-env', 'prod'], ['wire', '--env', 'prod'],
    ['wire', '--worker-env', '--name'], ['wire', '--project-id', ''], ['wire', '--dir', '.', '--dir', '..']]) {
    const result = run(args);
    assert.equal(result.status, 2, args.join(' '));
    assert.deepEqual(result.calls, []);
  }
});

test('Exa verify sends only a private header and never writes', t => {
  const run = fixture(t);
  assert.deepEqual(run(['verify']).calls, ['search']);
  assert.equal(run(['verify']).status, 0);
  for (const invalid of ['line\nsecond', 'return\rvalue', 'contains space', '$expand', '  ']) {
    const result = run(['wire'], { EXA_SEARCH_API_KEY: invalid });
    assert.notEqual(result.status, 0);
    assert.deepEqual(result.calls, []);
  }
});

test('Exa transport and HTTP failures never deploy', t => {
  const run = fixture(t);
  for (const [STATUS, CURL_EXIT] of [['200', '28'], ['401', '0'], ['402', '0'], ['429', '0'], ['503', '0'], ['302', '0']]) {
    const result = run(['wire'], { STATUS, CURL_EXIT });
    assert.equal(result.status, 1);
    assert.deepEqual(result.calls, ['search']);
    assert.match(result.stderr, CURL_EXIT === '0' ? new RegExp(STATUS) : /transport/i);
  }
});

test('Exa Worker write selects one auth context and never retries an uncertain deployment', t => {
  const run = fixture(t);
  const result = run(['wire', '--worker-env', 'preview'], { MODE: 'uncertain' });
  assert.equal(result.status, 1);
  assert.deepEqual(result.calls, ['search', 'put ' + result.project + ' secret put EXA_SEARCH_API_KEY --env preview scoped']);
  assert.match(result.stderr, /reconcile/i);
  const login = run(['wire', '--wrangler-login']);
  assert.equal(login.status, 0, login.stderr);
  assert.deepEqual(login.calls, ['search', 'put ' + login.project + ' secret put EXA_SEARCH_API_KEY login']);
});

test('Exa vault write is confirmed before deployment and failed persistence is visible', t => {
  const run = fixture(t);
  const args = ['wire', '--project-id', 'demo', '--env', 'test'];
  const success = run(args);
  assert.equal(success.status, 0, success.stderr);
  assert.equal(success.calls.length, 4);
  assert.equal(success.calls[0], 'search');
  assert.match(success.calls[1], /vault secrets set --file \/dev\/stdin --projectId demo --env test/);
  assert.match(success.calls[2], /vault secrets get EXA_SEARCH_API_KEY --projectId demo --env test/);
  assert.ok(success.calls[3].endsWith(' secret put EXA_SEARCH_API_KEY scoped'));
  for (const MODE of ['stale', 'read-error', 'write-error']) {
    const failed = run(args, { MODE });
    assert.equal(failed.status, 1);
    assert.ok(!failed.calls.some(call => call.startsWith('put ')));
  }
});

test('Exa vault reads ignore failed stdout and never rewrite their source', t => {
  const run = fixture(t);
  const args = ['wire', '--project-id', 'demo'];
  const result = run(args, { EXA_SEARCH_API_KEY: undefined });
  assert.equal(result.status, 0);
  assert.deepEqual(result.calls.map(line => line.split(' ')[0]), ['vault', 'search', 'put']);
  const failed = run(args, { EXA_SEARCH_API_KEY: undefined, MODE: 'read-error' });
  assert.notEqual(failed.status, 0);
  assert.ok(!failed.calls.includes('search'));
});

test('Exa legacy aliases apply only to the default key and failed broker output is ignored', t => {
  const run = fixture(t);
  const env = { EXA_SEARCH_API_KEY: undefined, BROKER_NAME: 'EXA_API_KEY' };
  const result = run(['verify'], env);
  assert.equal(result.status, 0);
  assert.deepEqual(result.calls, ['get EXA_SEARCH_API_KEY', 'get EXA_API_KEY', 'search']);
  for (const denied of [run(['verify', '--name', 'CUSTOM_EXA_KEY'], env), run(['verify'], { ...env, BROKER_EXIT: '1' })]) {
    assert.notEqual(denied.status, 0);
    assert.ok(!denied.calls.includes('search'));
  }
});

test('Exa separates Worker binding names from credential sources', t => {
  const run = fixture(t);
  const result = run(['wire', '--binding', 'CUSTOM', '--name', 'CUSTOM_EXA_KEY', '--from-broker'],
    { BROKER_NAME: 'CUSTOM_EXA_KEY', CUSTOM_EXA_KEY: 'ignored' });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.calls.slice(0, 2), ['get CUSTOM_EXA_KEY', 'search']);
  assert.ok(result.calls[2].endsWith(' secret put CUSTOM scoped'));
});

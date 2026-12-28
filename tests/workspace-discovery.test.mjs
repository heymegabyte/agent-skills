import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = id => readFileSync(new URL('../rules/' + id + '.md', import.meta.url), 'utf8');
const docker = read('docker-slim-all-containers');
const hygiene = read('repo-folder-hygiene');
const host = read('workstation-shared-provisioning-policy');
const actions = read('github-actions-manual-only');

test('routing summaries identify the relevant workspace task', () => {
  for (const [body, task] of [[docker, 'Dockerfile'], [hygiene, 'gitignore'],
    [host, 'install.doctor'], [actions, 'workflow_dispatch']]) {
    const description = body.split('\n---\n')[0].split('\n').find(line => line.startsWith('description: '));
    assert.match(description, /^description: Use when /);
    assert.ok(description.includes(task), task);
  }
  assert.match(hygiene, /git check-ignore -v --no-index/);
  assert.doesNotMatch(hygiene, /Angular/);
  assert.match(host, /swapon --show --noheadings/);
  assert.match(host, /approved runner/);
  assert.match(actions, /default branch/);
  assert.match(actions, /head_sha/);
  assert.match(actions, /block release/);
});

// Run the exact documented shell block without an external command search path.
function smoke(overrides = {}) {
  const pipeline = docker.split('```bash\n')[1].split('\n```')[0];
  const commands = `
hadolint() { printf 'lint\\n' >&2; return "$LINT"; }
slim() { printf 'slim %s\\n' "$*" >&2; }
sleep() { :; }
curl() { printf '%s\\n' "$STATUS"; }
docker() {
  printf 'docker %s\\n' "$*" >&2
  case "$1 $2" in
    "run "*) printf 'owned-id\\n' ;;
    "port "*) printf '127.0.0.1:40123\\n' ;;
    "image inspect") case "$*" in *:fat) printf '100\\n' ;; *) printf '%s\\n' "$SIZE" ;; esac ;;
    "build "*|"rm "*) : ;;
    *) return 10 ;;
  esac
}
`;
  const result = spawnSync('/bin/bash', ['--noprofile', '--norc', '-c', commands + pipeline], {
    env: { HOME: '/dev/null', PATH: '/dev/null', STATUS: '204', LINT: '0', SIZE: '50', ...overrides },
    timeout: 5000, encoding: 'utf8',
  });
  assert.ifError(result.error);
  return result;
}

test('lint precedes build and the smoke test uses an ephemeral loopback port', () => {
  const result = smoke();
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stderr, /^lint\ndocker build/);
  assert.equal(result.stderr.match(/^slim /gm)?.length, 1);
  assert.match(result.stderr, /127\.0\.0\.1::8080/);
  assert.match(result.stderr, /docker rm -f owned-id/);
  const lint = smoke({ LINT: '1' });
  assert.notEqual(lint.status, 0);
  assert.doesNotMatch(lint.stderr, /docker/);
});

test('non-2xx and image growth fail without leaving the test container behind', () => {
  for (const input of [{ STATUS: '302' }, { STATUS: '500' }, { STATUS: '000' }, { SIZE: '101' }]) {
    const result = smoke(input);
    assert.notEqual(result.status, 0, JSON.stringify(input));
    assert.match(result.stderr, /docker rm -f owned-id/);
  }
});

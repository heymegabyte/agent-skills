import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const launcher = fileURLToPath(new URL('../bin/paperclip-codex-context-mode.sh', import.meta.url));
const pin = '2e2069d61962a231d19d340beb82b94ccf2de13ec527455987e5cff10d6223b2';
const id = '01234567-89ab-cdef-0123-456789abcdef';
const node = realpathSync(process.execPath);
const fixture = `
import { readFileSync } from 'node:fs';
console.log(JSON.stringify([process.env.CONTEXT_MODE_DATA_DIR, process.argv.slice(2), readFileSync(0, 'utf8'), process.umask()]));
process.exitCode = 17;
`;

function setup(t) {
  const base = mkdtempSync(join(realpathSync(tmpdir()), 'context mode '));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const root = join(base, 'private state');
  const server = join(base, 'server.mjs');
  const script = join(base, 'launcher.sh');
  const source = readFileSync(launcher, 'utf8');
  assert.equal(source.split(pin).length, 2);
  mkdirSync(root, { mode: 0o700 });
  writeFileSync(server, fixture);
  writeFileSync(script, source.replace(pin, createHash('sha256').update(fixture).digest('hex')), {
    mode: 0o700,
  });
  const startup = join(base, 'startup');
  writeFileSync(startup, 'exit 36\n');
  function run(args = [node, server, root], runId = id, command = script, input) {
    const result = spawnSync(command, args, {
      env: {
        PATH: '/usr/bin:/bin',
        BASH_ENV: startup,
        NODE_OPTIONS: '--require=not-a-valid-context-preload',
        PAPERCLIP_RUN_ID: runId,
        CONTEXT_MODE_DATA_DIR: base,
      },
      // Invalid invocations exit before reading stdin. Only the positive test
      // sends a frame so a pipe-close race cannot mask a real rejection.
      input,
      encoding: 'utf8',
      timeout: 5000,
    });
    assert.ifError(result.error);
    return result;
  }
  return { base, root, server, run };
}

function rejected(result) {
  assert.equal(result.status, 2, result.stderr);
  assert.equal(result.stdout, '');
}

test('private run state survives reuse and keeps stdio, arguments and exit status', (t) => {
  const { root, run } = setup(t);
  for (const key of [id, id, id.replace('0', '9')]) {
    const result = run(undefined, key, undefined, 'protocol input\n');
    assert.equal(result.status, 17, result.stderr);
    assert.equal(result.stderr, '');
    const directory = join(root, key);
    assert.deepEqual(JSON.parse(result.stdout), [
      directory,
      ['--agent', 'codex'],
      'protocol input\n',
      0o077,
    ]);
    assert.equal(statSync(directory).mode & 0o7777, 0o700);
  }
  assert.equal(readdirSync(root).length, 2);
});

test('invalid identities, paths and server bytes leave no state', (t) => {
  const { root, run, server, base } = setup(t);
  for (const key of ['', '../escape', id + '\n', id + 'a']) rejected(run(undefined, key));
  rejected(run([]));
  rejected(run([base, server, root]));
  rejected(run([node, 'server.mjs', root]));
  rejected(run([node, server, root + '/.']));
  for (const [index, original] of [node, server, root].entries()) {
    const link = join(base, 'link' + index);
    symlinkSync(original, link);
    const args = [node, server, root];
    args[index] = link;
    rejected(run(args));
  }
  rejected(run(undefined, id, launcher));
  writeFileSync(server, fixture + '\n');
  rejected(run());
  assert.deepEqual(readdirSync(root), []);
});

test('root and existing worker modes must be exactly 0700 and links stay untouched', (t) => {
  const { root, run, base } = setup(t);
  const child = join(root, id);
  for (const path of [root, child]) {
    if (path === child) mkdirSync(child);
    for (const mode of [0o750, 0o1700]) {
      chmodSync(path, mode);
      rejected(run());
      assert.equal(statSync(path).mode & 0o7777, mode);
    }
    chmodSync(path, 0o700);
  }
  rmSync(child, { recursive: true });
  symlinkSync(base, child);
  rejected(run());
  assert.equal(realpathSync(child), base);
});

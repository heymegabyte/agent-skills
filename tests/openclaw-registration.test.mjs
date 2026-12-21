import assert from 'node:assert/strict';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import plugin from '../control-plane/openclaw-fleet/index.js';

const paths = ['admissionRoot', 'stateRoot', 'socketRoot', 'logRoot', 'graphBinary',
  'profileRoot', 'providerSocket', 'bubblewrap', 'runtimeRoot'];
const config = { ...Object.fromEntries(paths.map(key => [key, '/fixture/' + key])), protectedRoots: ['/private'] };
const valid = JSON.stringify(config);

function fixture(t) {
  const dir = fs.mkdtempSync(join(tmpdir(), 'fleet plugin '));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'private.json');
  const write = data => fs.writeFileSync(path, data, { mode: 0o600 });
  return { path, write };
}

function register(path) {
  const key = 'EMDASH_GRAPH_HARNESS_CONFIG';
  const previous = process.env[key];
  const cli = [], graph = [], errors = [];
  try {
    if (path === undefined) delete process.env[key];
    else process.env[key] = path;
    plugin.register({
      registerCliBackend: item => cli.push(item),
      registerAgentHarness: item => graph.push(item),
      logger: { error: message => errors.push(message) },
    });
  } finally {
    if (previous === undefined) delete process.env[key];
    else process.env[key] = previous;
  }
  assert.deepEqual(cli.map(item => item.id), ['fleet-cli']);
  assert.ok(cli[0].config.clearEnv.includes('OPENAI_API_KEY'));
  assert.ok(cli[0].config.clearEnv.includes('ANTHROPIC_API_KEY'));
  return { graph, errors };
}

function rejected(path) {
  assert.deepEqual(register(path), { graph: [], errors: ['Fleet graph harness configuration rejected'] });
}

test('graph registration is optional and accepts exactly 16 KiB of private configuration', t => {
  assert.deepEqual(register(), { graph: [], errors: [] });
  const { path, write } = fixture(t);
  write(valid.padEnd(16384));
  const { graph, errors } = register(path);
  assert.deepEqual(errors, []);
  assert.deepEqual(graph.map(item => item.id), ['fleet-graph']);
  write(valid.padEnd(16385));
  rejected(path);
  write(valid);
  fs.chmodSync(path, 0o644);
  rejected(path);
  fs.chmodSync(path, 0o600);
  fs.symlinkSync(path, path + '.link');
  rejected(path + '.link');
});

test('invalid UTF-8 and unusable paths never reach graph registration', t => {
  const { path, write } = fixture(t);
  for (const patch of [{ stateRoot: '/tmp/..' }, { protectedRoots: ['/tmp/./a'] },
    { runtimeRoot: '/fake\0bad' }, { subscriptionAuthFile: 'relative' }, { model: 'unsupported' }]) {
    write(JSON.stringify({ ...config, ...patch }));
    rejected(path);
  }
  const bytes = Buffer.from(valid);
  bytes[bytes.indexOf('fixture')] = 0xff;
  write(bytes);
  rejected(path);
});

test('the validated descriptor survives path replacement and closes on success and overflow', t => {
  const { path, write } = fixture(t);
  const original = fs.fstatSync;
  let observed;
  let grow = false;
  t.mock.method(fs, 'fstatSync', fd => {
    const info = original(fd);
    if (observed === undefined) {
      observed = fd;
      if (grow) fs.appendFileSync(path, ' '.repeat(16385));
      else {
        fs.renameSync(path, path + '.prior');
        write('{}');
      }
    }
    return info;
  });
  write(valid);
  assert.equal(register(path).graph.length, 1);
  assert.throws(() => original(observed), { code: 'EBADF' });
  observed = undefined;
  grow = true;
  write(valid);
  rejected(path);
  assert.throws(() => original(observed), { code: 'EBADF' });
});

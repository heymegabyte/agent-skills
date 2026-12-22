import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const packages = {
  fleet: ['cli.mjs', 'graph-admission.mjs', 'graph-harness.mjs', 'graph-worker.mjs', 'provider-relay.mjs'],
  voicekit: [],
};
const json = path => JSON.parse(readFileSync(path, 'utf8'));

for (const [name, modules] of Object.entries(packages)) {
  test(name + ' packs only runtime files and registers from an extracted archive', async t => {
    const source = fileURLToPath(new URL('../control-plane/openclaw-' + name + '/', import.meta.url));
    const root = mkdtempSync(join(tmpdir(), 'openclaw pack #'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    const cwd = join(root, 'source');
    mkdirSync(join(cwd, '__pycache__'), { recursive: true });
    const expected = ['package.json', 'openclaw.plugin.json', 'index.js', ...modules].sort();
    for (const file of expected) copyFileSync(join(source, file), join(cwd, file));
    for (const file of ['__pycache__/cli.pyc', 'private.json', 'run.log', 'scratch.mjs', 'cli.ts', 'cli.py']) {
      writeFileSync(join(cwd, file), 'fixture only');
    }
    const [packed] = JSON.parse(execFileSync('npm', [
      'pack', '--json', '--offline', '--ignore-scripts', '--pack-destination', root,
    ], { cwd, encoding: 'utf8', timeout: 30000 }));
    assert.deepEqual(packed.files.map(item => item.path).sort(), expected);
    const archive = join(root, packed.filename);
    const entries = execFileSync('tar', ['-tzf', archive], { encoding: 'utf8' }).trim().split('\n');
    assert.deepEqual(entries.sort(), expected.map(file => 'package/' + file));
    execFileSync('tar', ['-xzf', archive, '-C', root]);
    const dir = join(root, 'package');
    for (const file of expected) assert.deepEqual(readFileSync(join(dir, file)), readFileSync(join(source, file)));
    const pkg = json(join(dir, 'package.json'));
    const manifest = json(join(dir, 'openclaw.plugin.json'));
    assert.equal(manifest.version, pkg.version);
    assert.deepEqual(pkg.openclaw.extensions, ['./index.js']);
    const { default: plugin } = await import(pathToFileURL(join(dir, pkg.openclaw.extensions[0])));
    assert.equal(plugin.id, manifest.id);
    assert.equal(plugin.name, manifest.name);
    assert.equal(manifest.configSchema.additionalProperties, false);
    if (name === 'voicekit') {
      assert.equal(manifest.activation.onStartup, false);
      assert.deepEqual(plugin.configSchema, manifest.configSchema);
      plugin.register({});
      return;
    }
    const config = join(root, 'graph.json');
    const paths = ['admissionRoot', 'stateRoot', 'socketRoot', 'logRoot', 'graphBinary',
      'profileRoot', 'providerSocket', 'bubblewrap', 'runtimeRoot'];
    writeFileSync(config, JSON.stringify({
      ...Object.fromEntries(paths.map(path => [path, join(root, path)])), protectedRoots: [root],
    }), { mode: 0o600 });
    const key = 'EMDASH_GRAPH_HARNESS_CONFIG';
    const prior = process.env[key];
    const backends = [], harnesses = [];
    try {
      process.env[key] = config;
      plugin.register({
        registerCliBackend: backend => backends.push(backend),
        registerAgentHarness: harness => harnesses.push(harness.id),
      });
    } finally {
      if (prior === undefined) delete process.env[key];
      else process.env[key] = prior;
    }
    assert.deepEqual(backends.map(item => item.id), manifest.cliBackends);
    assert.deepEqual(manifest.setup.cliBackends, manifest.cliBackends);
    assert.deepEqual(harnesses, manifest.activation.onAgentHarnesses);
    assert.deepEqual(backends[0].config.args, [realpathSync(join(dir, 'cli.mjs'))]);
    execFileSync(process.execPath, ['--check', backends[0].config.args[0]]);
  });
}

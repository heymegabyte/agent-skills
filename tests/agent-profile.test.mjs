import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';

const root = join(import.meta.dirname, '..');
const cli = join(root, 'bin/agent-profile.mjs');

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'agent profile '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  function invoke(args, status = 0) {
    const result = spawnSync(process.execPath, args, {
      cwd: dir, env: { HOME: dir }, encoding: 'utf8', timeout: 5000,
    });
    assert.ifError(result.error);
    assert.equal(result.status, status, result.stderr + result.stdout);
    return result;
  }
  function reject(...args) {
    const result = invoke([cli, ...args], 1);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /^agent-profile:/);
    assert.doesNotMatch(result.stderr, /private-marker|\n\s+at /);
  }
  return {
    dir, invoke, reject,
    run: (...args) => invoke([cli, ...args]),
    pkg: data => writeFileSync(join(dir, 'package.json'), JSON.stringify(data)),
  };
}

test('no-argument detection reads the current project and honors npm executable forms', t => {
  const { dir, run, pkg } = fixture(t);
  for (const input of [{ bin: 'cli.js' }, { bin: { tool: 'cli.js' } }, { directories: { bin: 'bin' } }]) {
    pkg(input);
    const result = run();
    assert.match(result.stderr, /auto-detected "library-cli"/);
    assert.ok(result.stderr.includes(dir));
    assert.match(result.stdout, /Library \/ CLI Tool/);
  }
  pkg({ bin: {} });
  assert.match(run().stderr, /marketing-site/);
});

test('service evidence wins over Wrangler and CLI metadata', t => {
  const { dir, run, pkg } = fixture(t);
  for (const file of ['wrangler.toml', 'wrangler.json', 'wrangler.jsonc']) {
    writeFileSync(join(dir, file), '');
    for (const dep of ['hono', 'drizzle-orm', 'better-auth']) {
      pkg({ dependencies: { [dep]: '1' }, bin: 'cli.js' });
      assert.match(run('.').stderr, /auto-detected "saas"/);
    }
    rmSync(join(dir, file));
  }
  pkg({ devDependencies: { express: '1' } });
  writeFileSync(join(dir, 'wrangler.toml'), '');
  assert.match(run('.').stderr, /auto-detected "saas"/);
});

test('relative paths and config file shapes inform detection without running project code', t => {
  const { dir, run } = fixture(t);
  const site = join(dir, 'web site');
  mkdirSync(site);
  writeFileSync(join(site, 'package.json'), '{"bin":"cli.js"}');
  writeFileSync(join(site, 'vite.config.mts'), 'throw new Error("unused")');
  assert.match(run('web site').stderr, /marketing-site/);
  mkdirSync(join(site, 'angular.json'));
  assert.match(run('web site').stderr, /marketing-site/);
  writeFileSync(join(site, 'next.config.ts'), 'throw new Error("unused")');
  assert.match(run('--', 'web site').stderr, /"saas"/);
});

test('explicit profiles bypass detection and return only catalog agents with stable exclusions', t => {
  const { run, dir } = fixture(t);
  writeFileSync(join(dir, 'package.json'), 'private-marker');
  function profile(type) {
    const result = run('--project-type', type);
    assert.equal(result.stderr, '');
    const names = [...result.stdout.matchAll(/^  ([\w.-]+)$/gm)].map(match => match[1]);
    assert.ok(result.stdout.includes(names.length + ' agents recommended'));
    assert.equal(new Set(names).size, names.length);
    for (const name of names) {
      const file = realpathSync(join(root, 'agents', name + '.md'));
      assert.equal(dirname(file), realpathSync(join(root, 'agents')));
      assert.equal(readFileSync(file, 'utf8').match(/^name: (.+)$/m)?.[1], basename(file, '.md'));
    }
    return names;
  }
  const all = profile('saas');
  assert.equal(all.length, 20);
  assert.deepEqual(profile('library-cli'), all.filter(id => !['seo-auditor', 'visual-qa', 'deploy-verifier'].includes(id)));
  assert.deepEqual(profile('marketing-site'), all.filter(id => !['migration-agent', 'cost-estimator', 'incident-responder'].includes(id)));
  assert.match(run('missing', '--project-type=saas').stdout, /SaaS/);
});

test('invalid arguments and nonproject paths fail without partial output', t => {
  const { reject, pkg } = fixture(t);
  pkg({});
  for (const args of [
    ['--project-type'], ['--project-type', 'constructor'], ['--project-type', '__proto__'],
    ['--project-type', 'saas', '--project-type', 'library-cli'], ['--bogus'], ['--project-type='],
    ['.', '.'], ['missing'], ['package.json'], [''],
  ]) reject(...args);
});

test('malformed manifests and linked package files never yield a recommendation', t => {
  const { dir, reject } = fixture(t);
  const path = join(dir, 'package.json');
  for (const value of ['private-marker', 'null', '[]', '{"dependencies":[]}', '{"bin":true}',
    '{"dependencies":{"hono":false}}', '{"dependencies":{"hono":null}}', '{"devDependencies":{"express":1}}', '{"bin":{"":"tool.js"}}',
    Buffer.concat([Buffer.from('{"private-marker":"'), Buffer.from([255]), Buffer.from('"}')])]) {
    writeFileSync(path, value);
    reject('.');
  }
  rmSync(path);
  mkdirSync(path);
  reject('.');
  rmSync(path, { recursive: true });
  symlinkSync(join(dir, 'missing'), path);
  reject('.');
});

test('help and importing the module skip project detection', t => {
  const { invoke, run } = fixture(t);
  const help = run('--help');
  assert.match(help.stdout, /Usage:.*--project-type/);
  assert.equal(help.stderr, '');
  const imported = invoke(['--input-type=module', '-e', 'import ' + JSON.stringify(pathToFileURL(cli).href)]);
  assert.equal(imported.stdout + imported.stderr, '');
});

test('diagnostics keep control characters in paths and options out of terminal output', t => {
  const { dir, run, invoke } = fixture(t);
  const path = 'local\x1b[31m\nproject';
  mkdirSync(join(dir, path));
  for (const result of [run(path), invoke([cli, '--' + path], 1)]) {
    assert.doesNotMatch(result.stderr.trimEnd(), /[\x00-\x1f\x7f-\x9f]/);
  }
});

#!/usr/bin/env node
/** Build checked-in servers in fresh directories. Only --verify-stdio starts local provider processes. */
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { isDeepStrictEqual, parseArgs } from 'node:util';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const fleet = resolve(import.meta.dirname, '../mcp-servers');
const read = file => JSON.parse(readFileSync(file, 'utf8'));

export function checkLock(manifest, lock) {
  const label = manifest.name;
  assert.equal(lock.name, label, label + ' lock name');
  assert.equal(lock.lockfileVersion, 3, label + ' lockfile version');
  const root = lock.packages[''];
  for (const key of ['name', 'version', 'dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']) {
    assert.deepEqual(root[key], manifest[key], label + ' lock root ' + key);
  }
  for (const name of Object.keys({ ...manifest.dependencies, ...manifest.devDependencies, ...manifest.optionalDependencies })) {
    assert.ok(lock.packages['node_modules/' + name], label + ' missing ' + name);
  }
  for (const [path, pkg] of Object.entries(lock.packages)) {
    if (!path) continue;
    // These builds use unaliased registry tarballs, including nested and scoped packages.
    const names = path.split('/node_modules/');
    names[0] = names[0].slice('node_modules/'.length);
    const name = names.at(-1);
    const filename = name.split('/').at(-1);
    const expected = 'https://registry.npmjs.org/' + name + '/-/' + filename + '-' + pkg.version + '.tgz';
    assert.ok(path.startsWith('node_modules/') && names.every(part => /^(?:@[\w-][\w.-]*\/)?[\w-][\w.-]*$/.test(part))
      && typeof pkg.version === 'string' && /^\d+\.\d+\.\d+(?:[-+][\w.+-]+)?$/.test(pkg.version)
      && !pkg.link && pkg.resolved === expected, label + ' invalid registry record ' + path);
    const digest = typeof pkg.integrity === 'string' && pkg.integrity.startsWith('sha512-')
      ? pkg.integrity.slice(7) : '';
    assert.ok(digest.length === 88 && digest.endsWith('==')
      && Buffer.from(digest, 'base64').toString('base64') === digest, label + ' integrity ' + path);
  }
}

export function checkShared(reference, lock, manifest, override) {
  assert.deepEqual({ ...reference, name: manifest.name }, manifest, manifest.name + ' requires a separate build graph');
  if (!override) return;
  checkLock(manifest, override);
  const expected = structuredClone(lock);
  expected.name = expected.packages[''].name = manifest.name;
  assert.ok(isDeepStrictEqual(expected, override), manifest.name + ' generated lock drift');
}

function plans() {
  const { servers } = read(join(fleet, '_registry.json'));
  const names = readdirSync(fleet, { withFileTypes: true }).filter(d => d.isDirectory() && d.name.endsWith('-mcp')).map(d => d.name).sort();
  assert.deepEqual(servers.map(s => s.name), names, 'Regenerate the server registry before building');
  const paired = new Set(servers.flatMap(s => s.supersedes ? [s.name, s.supersedes] : []));
  const jobs = servers.map(({ name, toolCount }) => {
    const dir = join(fleet, name, 'mcp-server');
    const manifest = read(join(dir, 'package.json'));
    assert.equal(manifest.name, name);
    const file = join(dir, 'package-lock.json');
    const lock = existsSync(file) ? read(file) : null;
    return { name, dir, manifest, lock, toolCount };
  });
  const common = jobs.find(job => job.name === 'resend-mcp');
  assert.ok(common?.lock, 'Missing generated server reference lock');
  checkLock(common.manifest, common.lock);
  for (const job of jobs) {
    if (paired.has(job.name)) checkShared(common.manifest, common.lock, job.manifest, job.lock);
    else checkLock(job.manifest, job.lock);
  }
  return [[common, jobs.filter(job => paired.has(job.name))],
    ...jobs.filter(job => !paired.has(job.name)).map(job => [job, [job]])];
}

export function checkResendBuild(target, dir) {
  const outputs = readdirSync(join(target, 'dist')).sort();
  assert.deepEqual(outputs, ['index.js', 'mcp-error-response.js'], 'Review new Resend build outputs');
  for (const file of outputs) {
    const output = join('dist', file);
    assert.ok(readFileSync(join(target, output)).equals(readFileSync(join(dir, output))), 'Resend build differs at ' + output);
  }
  assert.deepEqual(readdirSync(join(dir, 'dist')).sort(), outputs, 'Review tracked Resend build outputs');
}

function verifyStdio(target, toolCount) {
  const frames = [
    { id: 1, method: 'initialize', params: { protocolVersion: '2025-11-25', capabilities: {},
      clientInfo: { name: 'offline-check', version: '1' } } },
    { method: 'notifications/initialized' },
    { id: 2, method: 'tools/call', params: { name: 'private-marker', arguments: {} } },
    { id: 3, method: 'tools/list', params: {} },
  ];
  const input = frames.map(frame => JSON.stringify({ jsonrpc: '2.0', ...frame })).join('\n') + '\n';
  const result = spawnSync(process.execPath, [
    '--import', 'data:text/javascript,globalThis.fetch=()=>process.exit(86)', 'dist/index.js',
  ], { cwd: target, env: {}, encoding: 'utf8', input, timeout: 15000, maxBuffer: 8 * 1024 * 1024 });
  assert.ifError(result.error);
  assert.equal(result.status, 0, 'Offline MCP process failed');
  assert.ok(!result.stdout.includes('private-marker') && !result.stderr.includes('private-marker'), 'Reflected tool name');
  const replies = result.stdout.trim().split('\n').map(line => JSON.parse(line));
  assert.deepEqual(replies.map(frame => frame.id).sort(), [1, 2, 3]);
  assert.ok(replies.find(frame => frame.id === 1).result.serverInfo);
  const failure = replies.find(frame => frame.id === 2);
  assert.equal(failure.error.code, -32602);
  assert.ok(!('result' in failure));
  assert.equal(replies.find(frame => frame.id === 3).result.tools.length, toolCount);
}

function build(work, reference, jobs, offline, probe) {
  const cwd = join(work, reference.name);
  mkdirSync(cwd);
  for (const file of ['package.json', 'package-lock.json']) copyFileSync(join(reference.dir, file), join(cwd, file));
  const options = { cwd, stdio: 'inherit', timeout: 180000 };
  execFileSync('npm', ['ci', '--ignore-scripts', '--no-audit', '--no-fund', '--include=dev',
    ...(offline ? ['--offline'] : [])], options);
  execFileSync('npm', ['ls', '--all', '--json'], { ...options, stdio: ['ignore', 'ignore', 'inherit'] });
  const compiler = join(cwd, 'node_modules/typescript/bin/tsc');
  for (const { name, dir, toolCount } of jobs) {
    const target = join(cwd, name);
    mkdirSync(target);
    for (const path of ['src', 'test', 'tsconfig.json', 'package.json']) {
      if (existsSync(join(dir, path))) cpSync(join(dir, path), join(target, path), { recursive: true });
    }
    execFileSync(process.execPath, [compiler, '-p', join(target, 'tsconfig.json')], options);
    if (name === 'resend-mcp') {
      checkResendBuild(target, dir);
    }
    if (probe && reference.name === 'resend-mcp') {
      verifyStdio(target, toolCount);
      console.log('Verified stdio dispatch for ' + name);
    }
    console.log('Built ' + name + ' using ' + reference.name + ' lock');
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: { offline: { type: 'boolean' }, 'check-only': { type: 'boolean' }, 'verify-stdio': { type: 'boolean' } } });
  if (values['check-only'] && values['verify-stdio']) throw new Error('Stdio checks require a build');
  const groups = plans();
  console.log(groups.flatMap(([, jobs]) => jobs).length + ' server manifests, ' + groups.length + ' dependency graphs');
  if (!values['check-only']) {
    const work = mkdtempSync(join(tmpdir(), 'mcp-builds-'));
    try {
      for (const [reference, jobs] of groups) build(work, reference, jobs, values.offline, values['verify-stdio']);
    } finally {
      rmSync(work, { recursive: true, force: true });
    }
  }
}

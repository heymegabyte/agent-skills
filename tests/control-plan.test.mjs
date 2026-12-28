import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

function project(t) {
  const root = mkdtempSync(join(tmpdir(), 'ccctl fixture '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const cli = join(root, 'ccctl.mjs');
  copyFileSync(new URL('../control-plane/ccctl.mjs', import.meta.url), cli);
  function write(name, body) {
    const path = join(root, name);
    mkdirSync(join(path, '..'), { recursive: true });
    writeFileSync(path, typeof body === 'string' ? body : JSON.stringify(body));
  }
  function run(args, status = 0, cwd = root) {
    const result = spawnSync(process.execPath, [cli, ...args], {
      cwd, encoding: 'utf8', timeout: 5000, env: { HOME: root, CCCTL_REPO_ROOTS: root },
    });
    assert.ifError(result.error);
    const data = JSON.parse(result.stdout);
    assert.equal(result.status, status, JSON.stringify(data));
    assert.equal(data.ok, status === 0);
    return data;
  }
  return { root, run, write };
}

test('JSONC routes use a hostname and ignore named environments and wildcard hosts', t => {
  const { write, run } = project(t);
  write('site/wrangler.jsonc', `{
    "name": "fixture", "routes": ["*.other.test/*", {"pattern": "https://www.demo.test/blog/*"}],
    "env": { "staging": { "route": "staging.test/*" } }, // only top level
  }`);
  const { target } = run(['resolve', 'WWW.DEMO.TEST']);
  assert.equal(target.worker, 'fixture');
  assert.equal(target.prodUrl, 'https://www.demo.test');
  assert.equal(target.framework, 'worker');
  assert.equal(target.deployCmd, 'npx wrangler deploy');
  run(['resolve', 'staging.test'], 1);
  run(['resolve', 'foo.other.test'], 1);
});

test('TOML excludes comments, nested bindings and staging routes', t => {
  const { write, run } = project(t);
  write('site/wrangler.toml', `name = 'worker'
# pattern = "obsolete.test"
routes = [
  { pattern = "prod.test/*" },
  "second.test/*"
]
[env.preview]
route = "preview.test/*"
[[env.preview.routes]]
pattern = "obsolete.test"
`);
  const { target } = run(['resolve', './site']);
  assert.equal(target.worker, 'worker');
  assert.equal(target.prodUrl, 'https://prod.test');
  assert.deepEqual(target.aliases, ['second.test']);
  run(['resolve', 'obsolete.test'], 1);
  run(['resolve', 'preview.test'], 1);
});

test('manifest aliases keep canonical URLs and package commands follow the override', t => {
  const { write, run } = project(t);
  write('site/.claude/site.json', { domain: 'prod.test', aliases: ['alias.test'], packageManager: 'pnpm' });
  write('site/package.json', { scripts: { deploy: 'deploy-local', build: 'build-local' } });
  const { target } = run(['resolve', 'Alias.test']);
  assert.equal(target.domain, 'prod.test');
  assert.equal(target.prodUrl, 'https://prod.test');
  assert.equal(target.buildCmd, 'pnpm run build');
  assert.equal(target.deployCmd, 'pnpm run deploy');
});

test('unresolved and ambiguous projects fail with one JSON document', t => {
  const { write, run } = project(t);
  write('site/wrangler.toml', 'route = "prod.test/*"');
  write('other/wrangler.json', { route: 'prod.test/*' });
  assert.match(run(['resolve', 'prod.test'], 1).error, /ambiguous/i);
  run(['plan', 'missing.test', 'copy'], 1);
  run(['resolve', './unknown'], 1);
  run(['plan', 'logo'], 1);
});

test('classification considers all words and repeated path options', t => {
  const { run } = project(t);
  assert.equal(run(['classify', 'change', 'donations']).lane, 'high');
  assert.equal(run(['classify', 'logo', '--files', 'wrangler.jsonc', '--files', 'public/icon.svg']).lane, 'high');
  assert.equal(run(['classify', 'logo', '--files=worker\\auth\\index.ts']).lane, 'high');
  assert.equal(run(['classify', 'style', '--files', 'src/components/Card.tsx']).lane, 'normal');
  assert.equal(run(['classify', 'logo', '--files', 'public/icon.svg']).lane, 'fast');
  assert.match(run(['classify', 'logo']).reasons[0], /no files/);
});

test('a multiword local plan does not mistake its first verb for a project', t => {
  const { write, run } = project(t);
  write('package.json', { name: 'fixture', packageManager: 'pnpm@10.0.0' });
  const plan = run(['plan', 'update', 'billing', 'logo']);
  assert.equal(plan.intent, 'update billing logo');
  assert.equal(plan.risk.lane, 'high');
  assert.equal(plan.target.packageManager, 'pnpm');
});

test('cache plans separate immutable assets, mapped URLs and unresolved output', t => {
  const { run } = project(t);
  const plan = files => run(['invalidation-plan', '--files', files]).steps.filter(s => s.strategy);
  assert.deepEqual(plan('dist/assets/logo.abcdef12.png').map(s => s.strategy), ['none']);
  const mixed = plan('public/a b#.png,public/a b#.png,dist/assets/logo.abcdef12.png,src/icon.svg');
  assert.deepEqual(mixed.flatMap(s => s.urls ?? []), ['/a%20b%23.png']);
  assert.ok(mixed.some(s => s.strategy.includes('inspect')));
  assert.ok(!mixed.some(s => s.strategy === 'none'));
  assert.ok(run(['invalidation-plan']).steps[0].strategy.includes('inspect'));
  assert.equal(plan('public/service-worker.js').find(s => s.file)?.file, 'public/service-worker.js');
});

test('invalid or missing flags fail locally before any HTTP request', t => {
  const { run } = project(t);
  for (const args of [['classify', '--files'], ['classify', '--file', 'abc'], ['invalidation-plan', '--files', 'a,,b'], ['oops']]) {
    assert.ok(run(args, 2).error);
  }
});

test('pending DNS never substitutes a guessed account or stale custom host', t => {
  const { write, run } = project(t);
  write('site/wrangler.toml', 'name = "site"\nworkers_dev = true\n[[routes]]\npattern = "demo.test/*"');
  write('site/.claude/site.json', { dnsStatus: 'pending-cutover' });
  const target = run(['resolve', 'demo.test']).target;
  assert.equal(target.liveUrl, null);
  assert.equal(target.verifyUrl, null);
  write('sites.jsonc', { defaults: { workersDevSubdomain: 'team' } });
  assert.equal(run(['resolve', 'demo.test']).target.verifyUrl, 'https://site.team.workers.dev');
});

test('mixed plans retain unmapped script evidence regardless of order', t => {
  const { run } = project(t);
  for (const files of ['src/page.tsx,src/other.js', 'src/other.js,src/page.tsx']) {
    const steps = run(['invalidation-plan', '--files', files]).steps;
    assert.deepEqual(steps.find(s => s.strategy?.includes('inspect'))?.files, ['src/other.js']);
  }
});

test('disagreeing manifest cannot silently redirect a registry lookup', t => {
  const { root, write, run } = project(t);
  write('sites.jsonc', { sites: [{ domain: 'requested.test', repo: join(root, 'target') }] });
  write('target/.claude/site.json', { domain: 'other.test' });
  assert.match(run(['resolve', 'requested.test'], 1).error, /conflict/i);
});

test('existing relative repository paths remain supported in plans', t => {
  const { write, run } = project(t);
  write('sites/demo/package.json', { scripts: { test: 'node --test' } });
  const plan = run(['plan', 'sites/demo', 'update', 'logo']);
  assert.equal(plan.target.testCmd, 'npm run test');
  assert.equal(plan.intent, 'update logo');
});

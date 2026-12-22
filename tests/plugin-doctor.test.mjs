import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';

const repo = resolve(import.meta.dirname, '..');
function fixture(t) {
  const home = mkdtempSync(join(tmpdir(), 'doctor test '));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const root = join(home, 'node_modules', 'plugin root');
  const user = join(home, '.claude');
  const state = join(home, 'state');
  const env = {
    HOME: home, PATH: dirname(process.execPath) + ':' + process.env.PATH,
    PYTHONUSERBASE: execFileSync('python3', ['-c', 'import site;print(site.getuserbase())'], { encoding: 'utf8' }).trim(),
    CLAUDE_PLUGIN_ROOT: root, AGENT_SKILLS_STATE_ROOT: state, PYTHONDONTWRITEBYTECODE: '1',
  };
  const options = { cwd: root, env, encoding: 'utf8', timeout: 15000 };
  function put(path, value) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, typeof value === 'string' ? value : JSON.stringify(value));
  }
  for (const item of ['bin', 'hooks']) cpSync(join(repo, item), join(root, item), { recursive: true });
  put(join(root, 'rules/test.md'), '# Test rule\n');
  put(join(root, 'bin/audit-crosslinks.mjs'), 'console.log(JSON.stringify({summary:{brokenCount:0,filesScanned:1},broken:[]}))');
  put(join(user, 'settings.json'), { enabledPlugins: { 'claude-skills@claude-skills': true } });
  put(join(user, '.last-update-result.json'), { timestamp: new Date().toISOString() });
  put(join(user, 'cache/sub/file'), 'abc');
  symlinkSync(user, join(user, 'cache/loop'));
  put(join(state, 'projects/one/file'), 'x');
  execFileSync('python3', ['bin/skill-router.py', 'sync-metadata'], options);
  const run = (...args) => spawnSync(process.execPath, ['bin/doctor.mjs', ...args], options);
  const report = (expected = 1) => {
    const r = run('--json', '--quiet');
    assert.equal(r.status, expected, r.stderr + r.stdout);
    const result = JSON.parse(r.stdout);
    assert.equal(result.total, 7);
    assert.equal(result.passed, result.checks.filter(c => c.pass).length);
    assert.equal(result.ok, expected === 0);
    return Object.fromEntries(result.checks.map(c => [c.name, c]));
  };
  return { home, root, user, state, options, run, report, put };
}

test('healthy JSON, quiet mode, usage and accurate totals in paths with spaces', t => {
  const { run, report } = fixture(t);
  const checks = report(0);
  assert.match(checks['Disk usage'].detail, /3 cache bytes.*1 project director/);
  assert.match(checks['Git status'].detail, /not a Git checkout/);
  const quiet = run('--quiet');
  assert.deepEqual([quiet.status, quiet.stdout, quiet.stderr], [0, '', '']);
  assert.equal(run('--unknown').status, 2);
  const json = JSON.parse(run('--json').stdout);
  assert.equal(json.passed, 6);
  assert.equal(json.skipped, 1);
});

test('broken manifest, disabled hooks, malformed update and link counts stay visible', t => {
  const { root, user, put, report, run } = fixture(t);
  put(join(root, 'hooks/hooks.json'), { hooks: {} });
  put(join(user, 'settings.json'), { disableAllHooks: true });
  put(join(user, '.last-update-result.json'), {});
  put(join(root, 'bin/audit-crosslinks.mjs'), 'console.log(JSON.stringify({summary:{filesScanned:1,brokenCount:2},broken:[{},{}]}))');
  const checks = report();
  for (const name of ['Hook wiring', 'Settings integrity', 'Update status', 'Crosslinks']) assert.equal(checks[name].pass, false, name);
  assert.match(checks.Crosslinks.detail, /2 broken/);
  const quiet = run('--quiet');
  assert.deepEqual([quiet.status, quiet.stdout, quiet.stderr], [1, '', '']);
  put(join(user, 'settings.json'), '{ "private-marker"');
  put(join(user, '.last-update-result.json'), { timestamp: new Date(Date.now() + 86400000).toISOString() });
  assert.equal(report()['Update status'].pass, false);
  assert.doesNotMatch(run('--json').stdout, /private-marker/);
});

test('a touched SQLite file cannot conceal stale metadata, changed sources or altered rows', t => {
  const { root, state, options, report, put } = fixture(t);
  const db = join(state, 'data/skills.db');
  const update = sql => execFileSync('python3', ['-c', 'import sqlite3,sys;c=sqlite3.connect(sys.argv[1]);c.execute(sys.argv[2]);c.commit()', db, sql], options);
  put(join(root, 'rules/test.md'), '# Edited\n');
  assert.match(report()['Skills.db'].detail, /index source mismatch/);
  put(join(root, 'rules/test.md'), '# Test rule\n');
  update("UPDATE meta SET value='1' WHERE key='last_metadata_sync'");
  const before = readFileSync(db);
  assert.equal(report()['Skills.db'].pass, false);
  assert.deepEqual(readFileSync(db), before);
  update("UPDATE meta SET value=strftime('%s','now') WHERE key='last_metadata_sync'");
  update("UPDATE skills SET name='altered'");
  assert.match(report()['Skills.db'].detail, /index row mismatch/);
  put(db, 'not sqlite');
  assert.equal(report()['Skills.db'].pass, false);
});

test('the installed SessionStart handler displays a claim', t => {
  const { root, put, options } = fixture(t);
  put(join(root, 'openspec/changes/example/owner.json'), { changeId: 'example', owner: 'test-owner', state: 'active' });
  const output = execFileSync('bash', ['hooks/openspec-ownership-session-start.sh'], options);
  assert.match(output, /example\ttest-owner\tactive/);
});

test('duplicate and missing handlers, disabled plugin, unsafe date and empty settings fail', t => {
  const { root, user, put, report } = fixture(t);
  const path = join(root, 'hooks/hooks.json');
  const manifest = JSON.parse(readFileSync(path, 'utf8'));
  const handlers = manifest.hooks.SessionStart[0].hooks;
  handlers.push(handlers[0]);
  put(path, manifest);
  put(join(user, 'settings.json'), { hooks: {} });
  put(join(user, '.last-update-result.json'), { timestamp: '2026-02-30T00:00:00Z' });
  const errors = report();
  for (const name of ['Hook wiring', 'Settings integrity', 'Update status']) assert.equal(errors[name].pass, false);
  handlers.pop();
  put(path, manifest);
  rmSync(join(root, 'hooks/openspec-ownership-precompact.sh'));
  put(join(user, 'settings.json'), { enabledPlugins: { 'claude-skills@claude-skills': false } });
  put(join(user, '.last-update-result.json'), { success: false, updatedAt: new Date().toISOString() });
  const next = report();
  assert.match(next['Hook wiring'].detail, /PreCompact/);
  assert.equal(next['Settings integrity'].pass, false);
  assert.equal(next['Update status'].pass, false);
});

test('counts real Git paths and does not follow the calling repository', t => {
  const { root, options, put, report } = fixture(t);
  execFileSync('git', ['init', '-q'], options);
  put(join(root, '.gitignore'), 'bin/\nhooks/\nrules/\n.gitignore\n');
  report(0);
  put(join(root, 'first\nsecond'), 'test');
  assert.match(report()['Git status'].detail, /^1 changed paths?$/);
});

test('update evidence rejects contradictory, malformed and cancelled results without rewriting the receipt', t => {
  const { user, put, report } = fixture(t);
  const path = join(user, '.last-update-result.json');
  const timestamp = new Date().toISOString();
  for (const extra of [
    '"success":false,"success":true', String.raw`"ok":false,"o\u006b":true`,
    '"success":"false"', '"ok":1', '"status":"cancelled"', '"status":"install_failed"',
    '"outcome":"failed","status":"success"', '"error_code":"E_INSTALL"', '"outcome":null',
    '"extra":{"a":0,"a":1}', '"extra":1e999', '"updatedAt":"2023-01-01T00:00:00Z"',
  ]) {
    const raw = JSON.stringify({ timestamp }).slice(0, -1) + ',' + extra + '}';
    put(path, raw);
    assert.equal(report()['Update status'].pass, false, extra);
    assert.equal(readFileSync(path, 'utf8'), raw);
  }
  put(path, { timestamp, updatedAt: timestamp, ok: true, success: true, outcome: 'success', status: 'updated',
    error_code: null, data: [{ key: '":{' }, { key: '}' }] });
  report(0);
});

test('ambiguous settings and child reports cannot certify a healthy plugin', t => {
  const { root, user, put, report } = fixture(t);
  put(join(user, 'settings.json'), '{"enabledPlugins":{},"enabledPlugins":{"claude-skills@claude-skills":true}}');
  put(join(root, 'bin/audit-crosslinks.mjs'),
    'console.log(\'{"summary":{"brokenCount":2,"brokenCount":0,"filesScanned":1},"broken":[]}\')');
  const checks = report();
  assert.equal(checks['Settings integrity'].pass, false);
  assert.equal(checks['Crosslinks'].pass, false);
});

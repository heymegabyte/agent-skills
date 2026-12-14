import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const target = 'https://example.invalid/';

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'ttfr-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  copyFileSync(new URL('../bin/validate-ttfr.mjs', import.meta.url), join(dir, 'cli.mjs'));
  function stub(name, source) {
    const mod = join(dir, 'node_modules', name);
    mkdirSync(mod, { recursive: true });
    writeFileSync(join(mod, 'package.json'), JSON.stringify({ type: 'module', exports: './index.js' }));
    writeFileSync(join(mod, 'index.js'), source);
  }
  stub('chrome-launcher', `
    import { appendFileSync } from 'node:fs';
    export async function launch({ chromeFlags }) {
      appendFileSync('events', JSON.stringify(chromeFlags) + '\\n');
      return { port: 9000, async kill() { appendFileSync('events', 'closed\\n'); } };
    }
  `);
  stub('lighthouse', `
    import { writeFileSync } from 'node:fs';
    export default async function audit(url, flags, config) {
      writeFileSync('call', JSON.stringify({ url, flags, config }));
      const { lcp = 1500, fcp = 900, mode } = JSON.parse(process.env.CASE);
      if (mode === 'freeze') globalThis.Date = class extends Date {
        constructor() { super('2020-02-08T13:00:00.000Z'); }
      };
      if (mode === 'throw') throw Error('audit failed');
      const configSettings = config.settings ?? {};
      if (mode === 'profile') configSettings.formFactor = 'incorrect';
      const paint = numericValue => ({ numericValue, numericUnit: 'millisecond', scoreDisplayMode: 'numeric' });
      const audits = { 'largest-contentful-paint': paint(lcp), 'first-contentful-paint': paint(fcp) };
      if (mode === 'error') audits['first-contentful-paint'].scoreDisplayMode = 'error';
      if (mode === 'missing') delete audits['largest-contentful-paint'];
      if (mode === 'units') audits['largest-contentful-paint'].numericUnit = 'second';
      return { lhr: { configSettings, audits, lighthouseVersion: '13.0.0', requestedUrl: url,
        runtimeError: mode === 'runtime' ? { code: 'FAILED' } : undefined } };
    }
  `);
  const history = join(dir, 'history');
  const read = name => readFileSync(join(dir, name), 'utf8');
  function run(input = {}, args = [], code = 0) {
    const proc = spawnSync(process.execPath, ['cli.mjs', '--ci', '--history=history', ...args], {
      cwd: dir, encoding: 'utf8', timeout: 10000, env: { CASE: JSON.stringify(input) },
    });
    assert.equal(proc.status, code, JSON.stringify({ input, args, out: proc.stdout, err: proc.stderr }));
    return proc.stdout.trim().split('\n').map(line => JSON.parse(line))[0];
  }
  const audit = (input, args = [], code) => run(input, ['--url=' + target, ...args], code);
  return { dir, history, read, run, audit };
}

test('reject malformed inputs before launching Chrome and keep dry run separate', t => {
  const { run, audit, dir } = fixture(t);
  for (const args of [[], ['--url=file:///a'], ['--url=https://a:b@example.invalid/'], ['--url=bad'],
    ...['--lcp=0', '--fcp=10ms', '--breakpoint=375a', '--breakpoint=500', '--fpc=800',
      '--url=' + target, '--lcp=9007199254740992', '--fcp=-1'].map(arg => ['--url=' + target, arg])]) {
    assert.equal(run({}, args, 2).status, 'error');
  }
  assert.equal(audit({}, ['--dry-run']).status, 'dry-run');
  assert.deepEqual(readdirSync(dir).sort(), ['cli.mjs', 'node_modules']);
});

test('all widths use the cold-cache profile, correct form factor and port', t => {
  const { audit, read } = fixture(t);
  for (const width of [375, 390, 768, 1024, 1280, 1920]) {
    assert.equal(audit({}, ['--breakpoint=' + width]).status, 'pass');
    const { flags, config } = JSON.parse(read('call'));
    assert.equal(flags.port, 9000);
    const s = config.settings;
    assert.equal(s.screenEmulation.width, width);
    assert.equal(s.formFactor, width <= 390 ? 'mobile' : 'desktop');
    assert.equal(s.disableStorageReset, false);
    assert.equal(s.throttlingMethod, 'devtools');
    assert.deepEqual(s.throttling, { requestLatencyMs: 100, downloadThroughputKbps: 1536,
      uploadThroughputKbps: 750, cpuSlowdownMultiplier: 6 });
  }
  assert.equal(read('events').match(/closed/g).length, 6);
  assert.doesNotMatch(read('events'), /--no-sandbox/);
});

test('missing or invalid measurements never pass and Chrome always closes', t => {
  const { audit, read } = fixture(t);
  const cases = [{ lcp: -2 }, { fcp: '800' }, { fcp: null },
    ...['missing', 'runtime', 'profile', 'throw', 'error', 'units'].map(mode => ({ mode }))];
  for (const input of cases) assert.equal(audit(input, [], 2).status, 'error');
  assert.equal(read('events').match(/closed/g).length, cases.length);
});

test('compare unrounded observations and keep recorded and emitted runs identical', t => {
  const { audit, history } = fixture(t);
  const pass = audit({ lcp: 2000, fcp: 1200, mode: 'freeze' });
  assert.equal(pass.status, 'pass');
  const failed = audit({ lcp: 2000.1, mode: 'freeze' }, [], 1);
  assert.equal(failed.status, 'fail');
  assert.equal(failed.ts, pass.ts);
  assert.equal(audit({}, ['--fcp=899'], 1).status, 'fail');
  const files = readdirSync(history);
  assert.equal(files.length, 3);
  const records = files.map(name => JSON.parse(readFileSync(join(history, name), 'utf8')));
  assert.deepEqual(records.find(record => record.status === 'pass'), pass);
  assert.deepEqual(records.find(record => record.metrics.lcp === 2000.1), failed);
});

test('use newest compatible passing record despite malformed lines, wrong profiles and failures', t => {
  const { audit, history } = fixture(t);
  const record = audit({ lcp: 1000 });
  const prior = { ...record, ts: '2020-01-01T00:00:00.000Z', metrics: { lcp: 900, fcp: 900 } };
  writeFileSync(join(history, 'zzz.ndjson'), [prior, { ...record, profile: 'old' },
    { ...record, metrics: {} }].map(x => JSON.stringify(x)).join('\n') + '\nbad line\n');
  assert.equal(audit({ lcp: 1050.1 }, [], 1).status, 'regression');
  assert.equal(audit({ lcp: 1050 }).status, 'pass');
  assert.equal(audit({ lcp: 1600 }, ['--breakpoint=390']).status, 'pass');
});

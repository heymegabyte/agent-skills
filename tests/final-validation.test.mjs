import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import {
  symlinkSync,
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  copyFileSync,
  existsSync,
  readFileSync,
  rmSync,
} from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { setTimeout as delay } from 'node:timers/promises';

const checks = [
  'bounded-drift-detector.ts',
  'python3',
  'check-route-health.mjs',
  'gen-codex-skills.mjs',
  'check-package-closure.mjs',
  'gen-harness-manifests.mjs',
  'bash',
  'validate-packs.mjs',
  'validate-skill-graph.mjs',
  'validate-agents.mjs',
  'python3',
];
const stub = `#!${process.execPath}
import fs from 'node:fs'
import {basename} from 'node:path'
import {spawn} from 'node:child_process'
const name=basename(process.argv[1])
const mode=process.env.MODE
const seen=fs.existsSync('trace')
fs.appendFileSync('trace',name+'\\n')
if(name==='git'){
 if(mode==='resist'||mode==='interrupt'){
   process.on('SIGTERM',()=>{})
   spawn(process.execPath,['-e',"setTimeout(()=>require('fs').writeFileSync('escaped','yes'),1500)"],{stdio:'ignore'})
   console.error("ready")
   setTimeout(()=>process.exit(3),2100)
 } else console.log((seen && mode==='change'?'b':'a').repeat(40))
}
if(name==='bounded-drift-detector.ts'){
 const findings=JSON.parse(fs.readFileSync('config/bounded-drift-targets.json')).targets.map(t=>({...t,status:t.class==='installed'?'UNVERIFIED':'PASS',classification:t.class==='installed'?'installed-root-not-supplied':'in-sync'}))
 if(mode==='omit')findings.shift()
 if(mode==='unknown')findings[0].status='UNVERIFIED'
 if(mode==='wrong')findings[1]=findings[0]
 console.log(JSON.stringify({status:'UNVERIFIED',sourceRevision:'a'.repeat(40),findings}))
}
if(mode===name)process.exit(7)
`;

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'validation-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const dir of ['bin', 'scripts', 'config']) mkdirSync(join(cwd, dir));
  symlinkSync(process.execPath, join(cwd, 'node'));
  const file = 'bin/run-perfect-loop.mjs';
  copyFileSync(new URL('../' + file, import.meta.url), join(cwd, file));
  writeFileSync(join(cwd, 'package.json'), '{"type":"module"}');
  writeFileSync(
    join(cwd, 'config/bounded-drift-targets.json'),
    JSON.stringify({
      targets: ['canonical', 'generated', 'installed'].map((id) => ({ id, class: id })),
    }),
  );
  for (const name of ['git', ...checks])
    writeFileSync(
      join(
        cwd,
        name.includes('.') ? (name === 'validate-packs.mjs' ? 'scripts/' : 'bin/') + name : name,
      ),
      stub,
      { mode: 0o755 },
    );
  const options = (MODE, timeout = '12000') => ({
    cwd,
    env: { ...process.env, PATH: cwd, MODE, PERFECT_LOOP_TIMEOUT_MS: timeout },
    encoding: 'utf8',
    timeout: 16000,
  });
  const run = (...args) => spawnSync(process.execPath, [file], options(...args));
  const trace = () =>
    existsSync(join(cwd, 'trace'))
      ? readFileSync(join(cwd, 'trace'), 'utf8').trim().split('\n')
      : [];
  return { run, trace, cwd, file, options };
}

const posix = { skip: process.platform === 'win32' };
test('invalid budgets fail before Git', posix, (t) => {
  const { run, trace } = fixture(t);
  for (const value of ['0', '-1', '', 'NaN', 'Infinity', '1.2', '2147483648'])
    assert.equal(run('', value).status, 2, value);
  assert.deepEqual(trace(), []);
});
test('checks run in order and distinguish missing installation evidence', posix, (t) => {
  const { run, trace } = fixture(t);
  const r = run('');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /installed targets remain unverified/i);
  assert.deepEqual(trace(), ['git', ...checks, 'git']);
});
for (const mode of ['omit', 'unknown', 'wrong', 'change', 'check-route-health.mjs'])
  test('reject ' + mode, posix, (t) => {
    const { run, trace } = fixture(t);
    const r = run(mode);
    assert.equal(r.status, 1, r.stderr);
    assert.match(
      r.stderr,
      mode === 'change' ? /revision changed/ : mode.includes('.') ? /exit 7/ : /drift report/,
    );
    if (mode !== 'change') assert.equal(trace().at(-1), mode.includes('.') ? mode : checks[0]);
  });
test('missing git is a controlled failure', posix, (t) => {
  const { run, cwd } = fixture(t);
  rmSync(join(cwd, 'git'));
  const r = run('');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /git ENOENT/);
  assert.doesNotMatch(r.stderr, /TypeError/);
});
for (const mode of ['resist', 'interrupt'])
  test('stop active Git group on ' + mode, posix, async (t) => {
    const { cwd, file, options, trace } = fixture(t);
    const child = spawn(
      process.execPath,
      [file],
      options(mode, mode === 'resist' ? '1000' : '10000'),
    );
    const closed = once(child, 'close');
    let stderr = '';
    child.stderr.on('data', (b) => (stderr += b));
    if (mode === 'interrupt') child.stderr.once('data', () => child.kill('SIGINT'));
    const [status] = await closed;
    assert.equal(status, mode === 'interrupt' ? 130 : 124, stderr);
    assert.deepEqual(trace(), ['git']);
    await delay(1700);
    assert.equal(existsSync(join(cwd, 'escaped')), false);
  });

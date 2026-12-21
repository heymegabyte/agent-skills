#!/usr/bin/env node
/** Bounded, read-only final validation loop required by AGENTS.md. */
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
function commands(sourceRevision) {
  return [
    [
      process.execPath,
      [
        '--experimental-strip-types',
        'bin/bounded-drift-detector.ts',
        '--source-root',
        ROOT,
        '--source-revision',
        sourceRevision,
        '--json',
      ],
    ],
    ['python3', ['-m', 'unittest', 'bin/__tests__/skill_router_test.py', '-v']],
    [process.execPath, ['bin/check-route-health.mjs']],
    [process.execPath, ['bin/gen-codex-skills.mjs', '--check']],
    [process.execPath, ['bin/check-package-closure.mjs']],
    [
      process.execPath,
      [
        '--experimental-strip-types',
        'bin/gen-harness-manifests.mjs',
        '--check-publish-instructions',
        '--source-root',
        ROOT,
        '--expected-revision',
        sourceRevision,
      ],
    ],
    ['bash', ['scripts/validate-skills.sh']],
    [process.execPath, ['scripts/validate-packs.mjs']],
    [process.execPath, ['bin/validate-skill-graph.mjs']],
    [process.execPath, ['bin/validate-agents.mjs']],
    ['python3', ['bin/eval-skill-router.py']],
  ];
}
const started = performance.now();
const timeout = process.env.PERFECT_LOOP_TIMEOUT_MS ?? '300000';
if (process.argv.length !== 2 || !/^[1-9]\d*$/.test(timeout) || Number(timeout) > 2147483647) {
  console.error(
    'Usage: node bin/run-perfect-loop.mjs (PERFECT_LOOP_TIMEOUT_MS must be 1..2147483647)',
  );
  process.exit(2);
}
const deadline = started + Number(timeout);
const grouped = process.platform !== 'win32';
let active;
let stopped;

function stop(reason, status) {
  if (stopped) return;
  stopped = new Error(reason);
  process.exitCode = status;
  const child = active;
  if (!child) return;
  child.stdout?.destroy();
  if (
    !Number.isSafeInteger(child.pid) ||
    child.pid <= 1 ||
    child.exitCode !== null ||
    child.signalCode !== null
  )
    return;
  try {
    if (grouped) process.kill(-child.pid, 'SIGKILL');
    else child.kill('SIGKILL');
  } catch (error) {
    if (error.code !== 'ESRCH') console.error('Could not terminate check:', error.message);
  }
}
for (const [name, status] of [
  ['SIGINT', 130],
  ['SIGTERM', 143],
  ['SIGHUP', 129],
]) {
  process.on(name, () => stop(name, status));
}
function expire() {
  stop('deadline exceeded', 124);
}
function guard() {
  if (performance.now() >= deadline) expire();
  if (stopped) throw stopped;
}

async function run(command, args, capture = false) {
  guard();
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: ROOT,
      detached: grouped,
      stdio: ['ignore', capture ? 'pipe' : 'inherit', 'inherit'],
    });
    active = child;
    const chunks = [];
    let size = 0;
    child.stdout?.on('data', (chunk) => {
      size += chunk.length;
      if (size > 1024 * 1024) stop('validation output exceeds 1 MiB', 1);
      else chunks.push(chunk);
    });
    child.stdout?.on('error', (error) => stop(error.message, 1));
    child.on('error', (error) => stop(error.message, 1));
    child.once('close', (code, signal) => {
      active = undefined;
      if (stopped) return reject(stopped);
      if (code !== 0)
        return reject(
          new Error(command + ' ' + args.join(' ') + ' failed: ' + (signal || 'exit ' + code)),
        );
      resolve(Buffer.concat(chunks).toString('utf8'));
    });
  });
}

async function revision() {
  const oid = (await run('git', ['rev-parse', '--verify', 'HEAD^{commit}'], true)).trim();
  if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(oid)) throw new Error('Invalid Git revision');
  return oid;
}

function checkReport(output, sourceRevision) {
  const { targets } = JSON.parse(
    readFileSync(resolve(ROOT, 'config/bounded-drift-targets.json'), 'utf8'),
  );
  const report = JSON.parse(output);
  const pending = new Map(targets.map((target) => [target.id, target.class]));
  const invalid = new Error('Invalid or incomplete drift report');
  if (
    !targets.length ||
    pending.size !== targets.length ||
    report.sourceRevision !== sourceRevision ||
    !Array.isArray(report.findings)
  )
    throw invalid;
  let missing = 0;
  for (const row of report.findings) {
    if (!pending.has(row.id) || pending.get(row.id) !== row.class) throw invalid;
    pending.delete(row.id);
    if (row.status === 'PASS') continue;
    if (
      row.class !== 'installed' ||
      row.status !== 'UNVERIFIED' ||
      row.classification !== 'installed-root-not-supplied'
    )
      throw invalid;
    missing++;
  }
  if (pending.size || report.status !== (missing ? 'UNVERIFIED' : 'PASS')) throw invalid;
  return missing;
}

const timer = setTimeout(expire, Math.max(1, Math.ceil(deadline - performance.now())));
try {
  const sourceRevision = await revision();
  const checks = commands(sourceRevision);
  let missing = 0;
  for (const [index, [command, args]] of checks.entries()) {
    console.log('\n== ' + command + ' ' + args.join(' ') + ' ==');
    const output = await run(command, args, index === 0);
    if (index === 0) {
      console.log(output);
      missing = checkReport(output, sourceRevision);
    }
  }
  if ((await revision()) !== sourceRevision)
    throw new Error('Source revision changed during validation');
  guard();
  console.log(
    '✓ perfect loop: ' +
      checks.length +
      ' repository checks passed in ' +
      ((performance.now() - started) / 1000).toFixed(1) +
      's' +
      (missing ? '. ' + missing + ' installed targets remain unverified.' : ''),
  );
} catch (error) {
  console.error('✗ perfect loop stopped: ' + error.message);
  process.exitCode ??= 1;
} finally {
  clearTimeout(timer);
}

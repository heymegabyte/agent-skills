import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import test from 'node:test';

const root = join(import.meta.dirname, '..');
const fixtureRoot = join(root, 'fixtures', 'theme-tools-release', 'controlled-registry');

function runVerifier(args: string[], cwd = root): Promise<{ status: number | null; stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['--experimental-strip-types', 'bin/theme-tools-release-chain.ts', ...args], {
      cwd,
      stdio: ['ignore', 'pipe', 'pipe']
    });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8').on('data', (chunk) => { stdout += chunk; });
    child.stderr.setEncoding('utf8').on('data', (chunk) => { stderr += chunk; });
    child.once('error', reject);
    child.once('close', (status) => resolve({ status, stdout, stderr }));
  });
}

test('controlled registry closes source, publication, consumer, behavior, and commit evidence', async () => {
  const metadata = JSON.parse(readFileSync(join(fixtureRoot, 'registry-metadata.json'), 'utf8'));
  const server = createServer((request, response) => {
    if (request.url === '/@theme.tools%2fprompt-hydration-probe') {
      response.writeHead(200, { 'content-type': 'application/json' });
      response.end(JSON.stringify(metadata));
      return;
    }
    if (request.url === metadata.versions['1.0.1'].dist.tarball) {
      response.end(readFileSync(join(fixtureRoot, 'theme.tools-prompt-hydration-probe-1.0.1.tgz')));
      return;
    }
    response.writeHead(404).end();
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const address = server.address();
    assert.ok(address && typeof address === 'object');
    const run = await runVerifier([
      'verify',
      '--scenario',
      join(fixtureRoot, 'scenario.json'),
      '--registry',
      `http://127.0.0.1:${address.port}`,
      '--json'
    ]);
    assert.equal(run.status, 0, `release-chain verifier failed:\n${run.stderr || run.stdout}`);
    const receipt = JSON.parse(run.stdout);
    assert.equal(receipt.state, 'closed');
    assert.equal(receipt.evidenceStrength, 'controlled-local-fixture');
    assert.equal(receipt.evidence.commitEvidence, 'simulated-fixture-identifiers');
    assert.equal(receipt.evidence.sourceRepository, 'heymegabyte/theme.tools');
    assert.equal(receipt.evidence.consumerRepository, 'heymegabyte/prompt-hydration-consumer');
    assert.ok(receipt.evidence.archiveBytes > 0);
    assert.deepEqual(JSON.parse(receipt.evidence.behaviorOutput), {
      name: '@theme.tools/prompt-hydration-probe', version: '1.0.1', consumer: 'agent-skills', behavior: 'verified',
    });
    assert.deepEqual(receipt.observed, {
      sourceVersion: '1.0.1',
      publishedVersion: '1.0.1',
      consumerVersion: '1.0.1',
      behavior: 'verified'
    });
    assert.equal(receipt.evidence.sourceCommit, '1111111111111111111111111111111111111111');
    assert.equal(receipt.evidence.consumerCommit, '2222222222222222222222222222222222222222');
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});

test('source-only evidence cannot satisfy the release-to-consumer chain', () => {
  const scenario = JSON.parse(readFileSync(join(fixtureRoot, 'scenario.json'), 'utf8'));
  const sourceOnly = new Set(['source-validation', 'source-commit']);
  const missing = scenario.requiredEvidence.filter((edge: string) => !sourceOnly.has(edge));
  assert.deepEqual(missing, [
    'registry-publication',
    'published-version-observation',
    'consumer-manifest',
    'consumer-lockfile',
    'consumer-behavior',
    'consumer-commit'
  ]);
});

test('blocked release preserves one exact idempotent resumable edge', async () => {
  const arguments_ = [
    'verify',
    '--scenario',
    join(fixtureRoot, 'scenario.json'),
    '--evidence-level',
    'source-only',
    '--json'
  ];
  const first = await runVerifier(arguments_);
  const second = await runVerifier(arguments_);
  assert.equal(first.status, 1);
  assert.equal(second.status, 1);
  const firstReceipt = JSON.parse(first.stdout);
  const secondReceipt = JSON.parse(second.stdout);
  assert.deepEqual(secondReceipt, firstReceipt);
  assert.equal(firstReceipt.state, 'blocked');
  assert.equal(firstReceipt.pendingExternalEdge.id, '@theme.tools/prompt-hydration-probe@1.0.1:release-to-consumer');
  assert.deepEqual(firstReceipt.pendingExternalEdge.missing, [
    'registry-publication',
    'published-version-observation',
    'consumer-manifest',
    'consumer-lockfile',
    'consumer-behavior',
    'consumer-commit'
  ]);
  assert.match(firstReceipt.pendingExternalEdge.resumableCommand, /--registry <registry-url> --json$/);
});

test('release evidence fails closed at the missing stage', async t => {
  const scratch = mkdtempSync(join(tmpdir(), 'release-check-'));
  t.after(() => rmSync(scratch, { recursive: true, force: true }));
  mkdirSync(join(scratch, 'bin'));
  for (const file of ['theme-tools-release-chain.ts', 'cli-entrypoint.ts']) {
    cpSync(join(root, 'bin', file), join(scratch, 'bin', file));
  }
  const fixture = join(scratch, 'fixtures/theme-tools-release/controlled-registry');
  cpSync(fixtureRoot, fixture, { recursive: true, filter: path => !path.endsWith('node_modules') });
  const scenarioFile = join(fixture, 'scenario.json');
  const scenario = JSON.parse(readFileSync(scenarioFile, 'utf8'));
  const metadata = JSON.parse(readFileSync(join(fixture, 'registry-metadata.json'), 'utf8'));
  const archive = readFileSync(join(fixture, 'theme.tools-prompt-hydration-probe-1.0.1.tgz'));
  let requests = 0;
  let payload: Buffer | undefined;
  const server = createServer((request, response) => {
    requests++;
    if (request.url === scenario.release.registryPath) response.end(JSON.stringify(metadata));
    else if (payload && request.url === metadata.versions['1.0.1'].dist.tarball) response.end(payload);
    else response.writeHead(404).end();
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const registry = `http://127.0.0.1:${address.port}`;
  async function expectBlocked(stage: string) {
    const run = await runVerifier(['verify', '--scenario', scenarioFile, '--registry',
      registry, '--json'], scratch);
    assert.equal(run.status, 1, run.stdout || run.stderr);
    const receipt = JSON.parse(run.stdout);
    assert.equal(receipt.state, 'blocked');
    assert.deepEqual(receipt.pendingExternalEdge.missing, [stage]);
  }
  payload = archive;
  for (const [replacement, stage] of [
    [{ consumer: { ...scenario.consumer, repository: 'other/consumer' } }, 'consumer-manifest'],
    [{ source: { ...scenario.source, repository: 'other/source' } }, 'source-validation'],
    [{ source: { ...scenario.source, commit: 'a'.repeat(40) } }, 'source-commit'],
    [{ consumer: { ...scenario.consumer, expectedCommit: 'b'.repeat(40) } }, 'consumer-commit'],
    [{ schemaVersion: '2.0.0' }, 'source-validation'],
    [{ requiredEvidence: [] }, 'source-validation'],
    [{ requiredEvidence: [...scenario.requiredEvidence.slice(1), 'source-commit'] }, 'source-validation'],
  ] as const) {
    writeFileSync(scenarioFile, JSON.stringify({ ...scenario, ...replacement }));
    await expectBlocked(stage);
  }
  writeFileSync(scenarioFile, JSON.stringify(scenario));
  for (const extra of [
    ['--evidence-level'], ['--evidence-level', 'source-only', '--evidence-level'],
    ['--registry', registry], ['--scenario', scenarioFile], ['--json'], ['--registry', ' '],
  ]) {
    const run = await runVerifier(['verify', '--scenario', scenarioFile, '--registry', registry, '--json', ...extra], scratch);
    assert.equal(run.status, 2, extra.join(' '));
    assert.equal(run.stdout, '');
  }
  assert.equal(requests, 0);
  payload = undefined;
  await expectBlocked('registry-publication');
  payload = Buffer.from('wrong archive');
  await expectBlocked('published-version-observation');
  payload = archive;
  metadata.versions['1.0.1'].name = 'wrong-package';
  await expectBlocked('published-version-observation');
  metadata.versions['1.0.1'].name = scenario.package;
  writeFileSync(scenarioFile, JSON.stringify({ ...scenario, source: { ...scenario.source, version: '1.0.0' } }));
  await expectBlocked('source-validation');
  writeFileSync(scenarioFile, JSON.stringify(scenario));
  const lockfile = join(fixture, 'consumer/package-lock.json');
  const lock = JSON.parse(readFileSync(lockfile, 'utf8'));
  lock.packages[''].dependencies[scenario.package] = '1.0.0';
  writeFileSync(lockfile, JSON.stringify(lock));
  await expectBlocked('consumer-lockfile');
  cpSync(join(fixtureRoot, 'consumer/package-lock.json'), lockfile);
  writeFileSync(join(fixture, 'consumer/verify.mjs'), 'console.log("{}");');
  await expectBlocked('consumer-behavior');
  assert.equal(readFileSync(join(fixture, 'consumer/verify.mjs'), 'utf8'), 'console.log("{}");');
});

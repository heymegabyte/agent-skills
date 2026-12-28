#!/usr/bin/env -S node --experimental-strip-types

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { parseArgs as parseOptions } from 'node:util';
import { fileURLToPath } from 'node:url';
import { isCliEntrypoint } from './cli-entrypoint.ts';

interface Scenario {
  readonly schemaVersion: string;
  readonly package: string;
  readonly source: { readonly repository: string; readonly commit: string; readonly version: string; readonly validated: boolean };
  readonly release: { readonly registryPath: string; readonly expectedVersion: string; readonly expectedIntegrity: string };
  readonly consumer: {
    readonly repository: string;
    readonly manifest: string;
    readonly lockfile: string;
    readonly expectedCommit: string;
    readonly verificationCommand: string;
  };
  readonly requiredEvidence: readonly string[];
};

interface Args { command: string; scenario: string; registry?: string; evidenceLevel?: string; json: boolean };

function parseArgs(argv: readonly string[]): Args {
  const [command = ''] = argv;
  const { values, tokens } = parseOptions({
    args: argv.slice(1),
    options: {
      scenario: { type: 'string' },
      registry: { type: 'string' },
      'evidence-level': { type: 'string' },
      json: { type: 'boolean', default: false },
    },
    tokens: true,
  });
  const seen = new Set<string>();
  for (const token of tokens) {
    if (token.kind !== 'option' || seen.has(token.name) || (token.value !== undefined && !token.value.trim())) {
      throw new Error('Expected each option once with a nonblank value');
    }
    seen.add(token.name);
  }
  const { scenario, registry, json, 'evidence-level': evidenceLevel } = values;
  if (command !== 'verify' || !scenario) throw new Error('usage: theme-tools-release-chain.ts verify --scenario PATH [--registry URL] [--evidence-level source-only] [--json]');
  return { command, scenario: resolve(scenario), registry, evidenceLevel, json };
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const fixture = resolve(root, 'fixtures/theme-tools-release/controlled-registry');
const consumer = resolve(fixture, 'consumer');
const archive = 'theme.tools-prompt-hydration-probe-1.0.1.tgz';
const packageName = '@theme.tools/prompt-hydration-probe';

const requiredStages = [
  'source-validation', 'source-commit', 'registry-publication', 'published-version-observation',
  'consumer-manifest', 'consumer-lockfile', 'consumer-behavior', 'consumer-commit',
];

interface Manifest {
  name: string;
  private?: boolean;
  scripts?: { verify?: string };
  version?: string;
  dependencies?: Record<string, string>;
  resolved?: string;
  integrity?: string;
}
interface Metadata {
  name: string;
  'dist-tags': { latest: string };
  versions: Record<string, Manifest & { dist: { integrity: string; tarball: string } }>;
}

function readJson<T>(path: string): T {
  return decodeJson<T>(readFileSync(path));
}

function decodeJson<T>(bytes: Uint8Array): T {
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
}

async function readResponse(response: Response, limit: number): Promise<Uint8Array | undefined> {
  if (response.status !== 200 || !response.body) {
    await response.body?.cancel();
    throw new Error('Expected a complete registry response');
  }
  const reader = response.body.getReader();
  const bytes = new Uint8Array(limit);
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return bytes.subarray(0, size);
      if (value.length > limit - size) {
        await reader.cancel();
        return;
      }
      bytes.set(value, size);
      size += value.length;
    }
  } finally {
    reader.releaseLock();
  }
}

function integrity(data: Uint8Array): string {
  return 'sha512-' + createHash('sha512').update(data).digest('base64');
}

// The local fixture registry serves a pinned artifact. The disposable consumer
// uses the exact downloaded bytes and never resolves a package over the network.
const verificationIntegrity = 'sha512-ETDX9yjha7RkfL+XTbAz5lBkm1nO54Y3pe1c/CzaB39CmPW4T3NQbrYJJrepkhYhxnZnJsQuJtH8wkDMF7VopA==';

function observeConsumer(bytes: Uint8Array, version: string, inputs: Record<string, Uint8Array>): string | undefined {
  const scratch = mkdtempSync(resolve(tmpdir(), 'release-probe-'));
  try {
    const cwd = resolve(scratch, 'consumer');
    mkdirSync(cwd);
    for (const [file, content] of Object.entries(inputs)) writeFileSync(resolve(cwd, file), content);
    writeFileSync(resolve(scratch, archive), bytes);
    const options = { cwd, encoding: 'utf8' as const, timeout: 30000, maxBuffer: 262144 };
    const install = spawnSync('npm', ['ci', '--ignore-scripts', '--offline', '--no-audit', '--no-fund',
      '--cache', resolve(scratch, 'cache')], options);
    if (install.status !== 0) return;
    const installed = resolve(cwd, 'node_modules', packageName);
    for (const file of ['package.json', 'index.mjs']) {
      if (!readFileSync(resolve(installed, file)).equals(readFileSync(resolve(fixture, 'probe', file)))) return;
    }
    const behavior = spawnSync(process.execPath, ['verify.mjs'], { ...options, env: {} });
    if (behavior.status !== 0) return;
    const result = JSON.parse(behavior.stdout);
    if (result?.behavior !== 'verified' || result.name !== packageName ||
        result.version !== version || result.consumer !== 'agent-skills') return;
    return behavior.stdout.trim();
  } catch {
    return;
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

function blockedReceipt(scenario: Scenario, missing: readonly string[]) {
  return {
    schemaVersion: '1.0.0',
    state: 'blocked',
    package: scenario.package,
    sourceVersion: scenario.source.version,
    pendingExternalEdge: {
      id: `${scenario.package}@${scenario.source.version}:release-to-consumer`,
      from: `source:${scenario.source.commit}`,
      to: `consumer:${scenario.consumer.repository}@${scenario.consumer.expectedCommit}`,
      missing,
      resumableCommand: `node --experimental-strip-types bin/theme-tools-release-chain.ts verify --scenario ${scenario.schemaVersion === '1.0.0' ? '<scenario>' : '<updated-scenario>'} --registry <registry-url> --json`
    },
    evidenceStrength: 'controlled-local-fixture',
    idempotencyKey: `${scenario.package}:${scenario.source.commit}:${scenario.consumer.expectedCommit}`
  };
}

export async function verifyReleaseChain(args: Args) {
  if (args.evidenceLevel !== undefined && args.evidenceLevel !== 'source-only') throw new Error('Unknown evidence level');
  const scenario = readJson<Scenario>(args.scenario);
  if (!scenario?.source || !scenario.release || !scenario.consumer) throw new Error('Incomplete release scenario');
  const blocked = (...missing: string[]) => ({ ok: false, receipt: blockedReceipt(scenario, missing) });
  if (scenario.schemaVersion !== '1.0.0' || !Array.isArray(scenario.requiredEvidence) ||
      scenario.requiredEvidence.length !== requiredStages.length ||
      !requiredStages.every(stage => scenario.requiredEvidence.includes(stage))) return blocked('source-validation');
  const expected = scenario.release.expectedVersion;
  const source = readJson<Manifest>(resolve(fixture, 'probe/package.json'));
  if (scenario.source.repository !== 'heymegabyte/theme.tools' || scenario.source.validated !== true || source.name !== scenario.package || scenario.package !== packageName ||
      source.version !== scenario.source.version || expected !== scenario.source.version) return blocked('source-validation');
  if (scenario.source.commit !== '1'.repeat(40)) return blocked('source-commit');
  if (args.evidenceLevel === 'source-only') return blocked(...requiredStages.slice(2));
  if (scenario.consumer.repository !== 'heymegabyte/prompt-hydration-consumer') return blocked('consumer-manifest');
  if (scenario.consumer.expectedCommit !== '2'.repeat(40)) return blocked('consumer-commit');
  if (!args.registry) return blocked('registry-publication', 'published-version-observation');
  const registry = new URL(args.registry);
  if (registry.protocol !== 'http:' || registry.hostname !== '127.0.0.1' || !registry.port ||
      registry.href !== registry.origin + '/' || scenario.release.registryPath !== '/@theme.tools%2fprompt-hydration-probe') {
    return blocked('registry-publication');
  }
  const fetchLocal = (path: string) => fetch(new URL(path, registry), { redirect: 'error', signal: AbortSignal.timeout(5000) });
  let metadata: Metadata;
  try {
    const response = await fetchLocal(scenario.release.registryPath);
    const body = await readResponse(response, 65536);
    if (!body) return blocked('registry-publication');
    metadata = decodeJson<Metadata>(body);
  } catch {
    return blocked('registry-publication');
  }
  const publishedVersion = metadata?.['dist-tags']?.latest;
  const published = metadata?.versions?.[expected];
  const tarball = '/@theme.tools/prompt-hydration-probe/-/prompt-hydration-probe-' + expected + '.tgz';
  const pinned = readFileSync(resolve(fixture, archive));
  if (metadata?.name !== packageName || publishedVersion !== expected || published?.name !== packageName ||
      published.version !== expected || published.dist?.tarball !== tarball ||
      published.dist.integrity !== scenario.release.expectedIntegrity || integrity(pinned) !== published.dist.integrity) {
    return blocked('published-version-observation');
  }
  let bytes: Uint8Array;
  try {
    const response = await fetchLocal(tarball);
    const body = await readResponse(response, pinned.length);
    if (body?.length !== pinned.length || integrity(body) !== published.dist.integrity) return blocked('published-version-observation');
    bytes = body;
  } catch {
    return blocked('registry-publication');
  }
  if (resolve(root, scenario.consumer.manifest) !== resolve(consumer, 'package.json')) return blocked('consumer-manifest');
  if (resolve(root, scenario.consumer.lockfile) !== resolve(consumer, 'package-lock.json')) return blocked('consumer-lockfile');
  let manifestBytes: Uint8Array;
  let manifest: Manifest;
  try {
    manifestBytes = readFileSync(resolve(consumer, 'package.json'));
    manifest = decodeJson<Manifest>(manifestBytes);
  } catch {
    return blocked('consumer-manifest');
  }
  if (manifest?.name !== 'prompt-hydration-controlled-consumer' || manifest.private !== true ||
      manifest.dependencies?.[packageName] !== expected) return blocked('consumer-manifest');
  let lockBytes: Uint8Array;
  let lock: { name: string; lockfileVersion: number; packages: Record<string, Manifest> };
  try {
    lockBytes = readFileSync(resolve(consumer, 'package-lock.json'));
    lock = decodeJson<typeof lock>(lockBytes);
  } catch {
    return blocked('consumer-lockfile');
  }
  const locked = lock?.packages?.['node_modules/' + packageName];
  const lockRoot = lock?.packages?.[''];
  if (lock?.lockfileVersion !== 3 || lock.name !== manifest.name || lockRoot?.name !== manifest.name ||
      lockRoot.dependencies?.[packageName] !== expected || locked?.version !== expected ||
      locked.integrity !== published.dist.integrity || locked.resolved !== 'file:../' + archive) return blocked('consumer-lockfile');
  let program: Uint8Array;
  try {
    program = readFileSync(resolve(consumer, 'verify.mjs'));
  } catch {
    return blocked('consumer-behavior');
  }
  if (scenario.consumer.verificationCommand !== 'node verify.mjs' || manifest.scripts?.verify !== 'node verify.mjs' ||
      integrity(program) !== verificationIntegrity) return blocked('consumer-behavior');
  const behaviorOutput = observeConsumer(bytes, expected, {
    'package.json': manifestBytes, 'package-lock.json': lockBytes, 'verify.mjs': program,
  });
  if (!behaviorOutput) return blocked('consumer-behavior');

  return {
    ok: true,
    receipt: {
      schemaVersion: '1.0.0',
      state: 'closed',
      package: scenario.package,
      observed: {
        sourceVersion: scenario.source.version,
        publishedVersion,
        consumerVersion: locked.version,
        behavior: 'verified'
      },
      evidence: {
        sourceRepository: scenario.source.repository,
        sourceCommit: scenario.source.commit,
        registry: args.registry,
        integrity: published.dist.integrity,
        consumerRepository: scenario.consumer.repository,
        consumerCommit: scenario.consumer.expectedCommit,
        archiveBytes: bytes.length,
        commitEvidence: 'simulated-fixture-identifiers',
        behaviorOutput
      },
      evidenceStrength: 'controlled-local-fixture',
      idempotencyKey: `${scenario.package}:${scenario.source.commit}:${scenario.consumer.expectedCommit}`
    }
  };
}

async function main() {
  try {
    const args = parseArgs(process.argv.slice(2));
    const result = await verifyReleaseChain(args);
    process.stdout.write(`${JSON.stringify(result.receipt, null, args.json ? 2 : 0)}\n`);
    if (!result.ok) process.exitCode = 1;
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 2;
  }
}

if (isCliEntrypoint(import.meta)) await main();

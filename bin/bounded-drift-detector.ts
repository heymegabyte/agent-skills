#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { isCliEntrypoint } from './cli-entrypoint.ts';

import { canonicalSourceRevision, checkManagedPolicy, ManagedPolicyError } from './manage-policy-blocks.ts';

export type DriftClass = 'canonical' | 'generated' | 'installed' | 'publish';
export interface DriftTarget { id: string; class: DriftClass; targetPath: string; mode: 'canonical-digest' | 'managed-block' | 'exact'; expectedPath?: string; expectedDigest?: string; sourceRevision?: string; optional?: boolean }
export interface DriftManifest { schemaVersion: 1; baselineRevision: string; canonicalPath: string; targets: DriftTarget[] }
export interface DriftFinding { id: string; class: DriftClass; status: 'PASS' | 'DRIFT' | 'UNVERIFIED'; classification: string; target: string; repair: { sourceRoot: string; sourceRevision: string; canonical: string; target: string; command: string; mutatesUnmanagedContent: false; requiresExplicitExecution: true } }

const revision = /^[a-f0-9]{40}$/;
function validatePath(path: string): void {
  if (typeof path !== 'string' || /[\\:\0\r\n]/.test(path) || path.split('/').some(part => !part || part === '.' || part === '..')) {
    throw new Error('Expected a relative drift path within its root');
  }
}

function validateManifest(manifest: DriftManifest): void {
  if (manifest?.schemaVersion !== 1 || typeof manifest.baselineRevision !== 'string' || !revision.test(manifest.baselineRevision)
    || !Array.isArray(manifest.targets) || !manifest.targets.length) throw new Error('Invalid drift manifest');
  validatePath(manifest.canonicalPath);
  const ids = new Set<string>();
  for (const target of manifest.targets) {
    if (!target || typeof target.id !== 'string' || !target.id.trim() || target.id !== target.id.trim() || ids.has(target.id)
      || !['canonical', 'generated', 'installed', 'publish'].includes(target.class)
      || !['canonical-digest', 'managed-block', 'exact'].includes(target.mode)
      || (target.optional !== undefined && typeof target.optional !== 'boolean')
      || (target.sourceRevision !== undefined && (typeof target.sourceRevision !== 'string' || !revision.test(target.sourceRevision)))) {
      throw new Error('Invalid or duplicate drift target');
    }
    ids.add(target.id);
    validatePath(target.targetPath);
    if (target.mode === 'exact') {
      validatePath(target.expectedPath!);
      if (target.class !== 'installed' && target.expectedPath === target.targetPath) throw new Error('Exact drift target compares itself');
    }
    if (target.mode === 'canonical-digest' && (typeof target.expectedDigest !== 'string' || !/^(sha256:)?[a-f0-9]{64}$/.test(target.expectedDigest))) {
      throw new Error('Invalid canonical digest');
    }
  }
}

// The caller can select a symlinked checkout root. Manifest descendants must be real directories and files.
interface ObservedFile {
  bytes: Buffer;
  dev: bigint;
  ino: bigint;
}

function readTarget(root: string, path: string): ObservedFile {
  let current = root;
  const parts = path.split('/');
  for (const [index, part] of parts.entries()) {
    current = join(current, part);
    const stat = lstatSync(current, { bigint: true });
    if (index === parts.length - 1) {
      if (!stat.isFile()) throw new Error('invalid-target-type');
      return { bytes: readFileSync(current), dev: stat.dev, ino: stat.ino };
    }
    if (!stat.isDirectory()) throw new Error('invalid-target-type');
  }
  throw new Error('invalid-target-type');
}

const quote = (value: string) => "'" + value.replaceAll("'", "'\\''") + "'";

export function detectBoundedDrift(input: { sourceRoot: string; sourceRevision: string; manifest: DriftManifest; installedRoot?: string }): { status: 'PASS' | 'DRIFT' | 'UNVERIFIED'; baselineRevision: string; sourceRevision: string; findings: DriftFinding[] } {
  const { manifest, sourceRevision } = input;
  if (typeof sourceRevision !== 'string' || !revision.test(sourceRevision)) throw new Error('sourceRevision must be an exact Git SHA');
  validateManifest(manifest);
  if (!input.sourceRoot?.trim()) throw new Error('A source root is required');
  const sourceRoot = resolve(input.sourceRoot);
  const canonicalPath = join(sourceRoot, manifest.canonicalPath);
  const canonicalBytes = readTarget(sourceRoot, manifest.canonicalPath).bytes;
  const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  const canonical = decoder.decode(canonicalBytes);
  const policySourceRevision = canonicalSourceRevision(canonical);
  const findings = manifest.targets.map((target): DriftFinding => {
    const root = target.class === 'installed' ? input.installedRoot : sourceRoot;
    const targetPath = root ? resolve(root, target.targetPath) : target.targetPath;
    const repair: DriftFinding['repair'] = { sourceRoot, sourceRevision, canonical: canonicalPath, target: targetPath,
      command: '', mutatesUnmanagedContent: false, requiresExplicitExecution: true };
    const finding = (status: DriftFinding['status'], classification: string): DriftFinding =>
      ({ id: target.id, class: target.class, status, classification, target: targetPath, repair });
    const unavailable = target.optional ? 'UNVERIFIED' : 'DRIFT';
    if (!root) return finding(unavailable, 'installed-root-not-supplied');
    let actual: ObservedFile;
    try {
      actual = readTarget(root, target.targetPath);
    } catch (error) {
      if (target.optional && error instanceof Error && 'code' in error && error.code === 'ENOENT') return finding('UNVERIFIED', 'optional-target-unavailable');
      return finding('DRIFT', 'target-unavailable');
    }
    try {
      if (target.mode === 'canonical-digest') {
        if (createHash('sha256').update(actual.bytes).digest('hex') !== target.expectedDigest!.replace(/^sha256:/, '')) return finding('DRIFT', 'canonical-digest-drift');
      } else if (target.mode === 'exact') {
        const expected = readTarget(sourceRoot, target.expectedPath!);
        if (actual.dev === expected.dev && actual.ino === expected.ino) return finding('DRIFT', 'exact-input-alias');
        if (!actual.bytes.equals(expected.bytes)) return finding('DRIFT', 'generated-output-drift');
      } else {
        checkManagedPolicy(decoder.decode(actual.bytes), canonical, policySourceRevision);
      }
      return finding('PASS', 'in-sync');
    } catch (error) {
      if (!(error instanceof ManagedPolicyError)) return finding('DRIFT', 'drift-check-failed');
      if (target.class !== 'canonical' && targetPath !== canonicalPath && ['managed-block-drift', 'missing-managed-block'].includes(error.classification)) {
        repair.command = `cd -- ${quote(sourceRoot)} && node --experimental-strip-types bin/manage-policy-blocks.ts install --canonical ${quote(canonicalPath)} --target ${quote(targetPath)} --source-root ${quote(sourceRoot)} --expected-revision ${sourceRevision} --in-place`;
      }
      return finding('DRIFT', error.classification);
    }
  });
  const verifiedSource = manifest.targets.some((target, index) => target.class === 'canonical'
    && target.mode === 'canonical-digest' && target.targetPath === manifest.canonicalPath && findings[index].status === 'PASS');
  if (!verifiedSource || findings.some(row => row.class === 'canonical' && row.status !== 'PASS')) {
    for (const row of findings) row.repair.command = '';
  }
  const status = findings.some((finding) => finding.status === 'DRIFT') ? 'DRIFT' : findings.some((finding) => finding.status === 'UNVERIFIED') ? 'UNVERIFIED' : 'PASS';
  return { status, baselineRevision: input.manifest.baselineRevision, sourceRevision: input.sourceRevision, findings };
}

function cli(): void {
  const { values } = parseArgs({ options: {
    'source-root': { type: 'string' }, 'source-revision': { type: 'string' },
    'installed-root': { type: 'string' }, manifest: { type: 'string' }, json: { type: 'boolean' },
  } });
  if (values['source-root'] !== undefined && !values['source-root'].trim()) throw new Error('A source root is required');
  const sourceRoot = resolve(values['source-root'] ?? '.');
  const sourceRevision = values['source-revision'];
  if (!sourceRevision) throw new Error('--source-revision is required');
  const manifest = JSON.parse(readFileSync(resolve(values.manifest ?? join(sourceRoot, 'config/bounded-drift-targets.json')), 'utf8')) as DriftManifest;
  const result = detectBoundedDrift({ sourceRoot, sourceRevision, manifest, installedRoot: values['installed-root'] });
  process.stdout.write(JSON.stringify(result, null, values.json ? 2 : 0) + '\n');
  process.exitCode = result.status === 'DRIFT' ? 1 : 0;
}
if (isCliEntrypoint(import.meta)) try { cli(); } catch (error) { console.error(error instanceof Error ? error.message : error); process.exitCode = 2; }

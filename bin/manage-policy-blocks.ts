#!/usr/bin/env node

import { createHash, randomUUID } from 'node:crypto';
import {
  closeSync, fchmodSync, fsyncSync, lstatSync, openSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync,
} from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { spawnSync } from 'node:child_process';
import { isCliEntrypoint } from './cli-entrypoint.ts';

const BEGIN_PREFIX = '<!-- EMDASH:POLICY:BEGIN';
const END = '<!-- EMDASH:POLICY:END -->';
const BEGIN_PATTERN = /<!-- EMDASH:POLICY:BEGIN(?: [^\n]*?)? -->/g;
const END_PATTERN = /<!-- EMDASH:POLICY:END -->/g;

export type PolicyMetadata = {
  policyId: string;
  version: string;
  digest: string;
  sourceRevision: string;
};

export type Projection = {
  metadata: PolicyMetadata;
  content: string;
  block: string;
  changed: boolean;
};

export class ManagedPolicyError extends Error {
  readonly classification: string;

  constructor(classification: string, message: string) {
    super(message);
    this.name = 'ManagedPolicyError';
    this.classification = classification;
  }
}

function sha256(content: string): string {
  return createHash('sha256').update(content).digest('hex');
}

function policyText(path: string): string {
  if (!lstatSync(path).isFile()) throw new ManagedPolicyError('invalid-policy-input', 'policy input must be a regular file');
  const bytes = readFileSync(path);
  try {
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    throw new ManagedPolicyError('invalid-utf8', 'expected UTF-8 text at ' + path);
  }
}

function frontmatterValue(header: string, key: string): string | undefined {
  const entries = header.split('\n').filter(line => line.startsWith(key + ':'));
  if (entries.length > 1) {
    throw new ManagedPolicyError('invalid-canonical-policy', 'duplicate field ' + key);
  }
  return entries[0]?.slice(key.length + 1).trim();
}

function normalizedSource(canonical: string): string {
  return canonical.replace(/^\uFEFF/, '').replaceAll('\r\n', '\n');
}

export function canonicalMetadata(canonical: string, sourceRevision: string): PolicyMetadata {
  const header = normalizedSource(canonical).match(/^---\n([\s\S]*?)\n---(?:\n|$)/)?.[1] ?? '';
  const policyId = frontmatterValue(header, 'policy_id');
  const version = frontmatterValue(header, 'policy_version') ?? frontmatterValue(header, 'version');
  if (!policyId || !version) {
    throw new ManagedPolicyError('invalid-canonical-policy', 'canonical policy requires policy_id and version frontmatter');
  }
  if (!/^[0-9a-f]{40}$/.test(sourceRevision)) {
    throw new ManagedPolicyError('invalid-source-revision', 'expected revision must be a full 40-character Git SHA');
  }
  return { policyId, version, digest: sha256(canonical), sourceRevision };
}

/**
 * Stable revision for the canonical policy source itself.
 *
 * A checkout HEAD cannot be embedded in files committed by that same HEAD: the
 * commit changes the value and creates perpetual post-commit drift.  This
 * content-addressed revision changes exactly when the canonical policy source
 * changes, while the separately verified selected checkout revision remains in
 * install/publish receipts.
 */
export function canonicalSourceRevision(canonical: string): string {
  return sha256(canonical).slice(0, 40);
}

function markers(target: string): { begin: RegExpMatchArray[]; end: RegExpMatchArray[] } {
  return {
    begin: [...target.matchAll(BEGIN_PATTERN)],
    end: [...target.matchAll(END_PATTERN)],
  };
}

function existingBounds(target: string): { start: number; end: number; begin: string } | null {
  const found = markers(target);
  if (found.begin.length > 1 || found.end.length > 1) {
    throw new ManagedPolicyError('duplicate-managed-block', 'target contains duplicate managed-policy delimiters');
  }
  if (found.begin.length !== found.end.length) {
    throw new ManagedPolicyError('malformed-managed-block', 'target contains an unmatched managed-policy delimiter');
  }
  const [begin] = found.begin;
  const [end] = found.end;
  if (!begin || !end) return null;
  const start = begin.index!;
  const endStart = end.index!;
  if (endStart < start) {
    throw new ManagedPolicyError('malformed-managed-block', 'managed-policy end delimiter precedes begin delimiter');
  }
  return { start, end: endStart + END.length, begin: begin[0] };
}

function digestFromBegin(begin: string): string | undefined {
  return begin.match(/\bdigest="sha256:([0-9a-f]{64})"/)?.[1];
}

export function renderManagedBlock(canonical: string, metadata: PolicyMetadata): string {
  const source = normalizedSource(canonical);
  const compactCore = source.match(/^>[ \t]+(.+)$/m)?.[1];
  const interpretationBoundary = source.match(/## Interpretation boundary\n\n([^\n]+)/)?.[1];
  const body = compactCore
    ? `${compactCore}${interpretationBoundary ? `\n\n${interpretationBoundary}` : ''}`
    : source.replace(/^---\n[\s\S]*?\n---\n?/, '').trimEnd();
  return `${BEGIN_PREFIX} id="${metadata.policyId}" version="${metadata.version}" digest="sha256:${metadata.digest}" source-revision="${metadata.sourceRevision}" -->\n${body}\n${END}`;
}

export function projectManagedPolicy(target: string, canonical: string, sourceRevision: string, previousCanonical?: string): Projection {
  const metadata = canonicalMetadata(canonical, sourceRevision);
  const bounds = existingBounds(target);
  if (bounds) {
    const installedDigest = digestFromBegin(bounds.begin);
    if (!installedDigest && bounds.begin !== BEGIN_PREFIX + ' -->') {
      throw new ManagedPolicyError('missing-managed-digest', 'managed-policy block has no valid digest metadata');
    }
    if (installedDigest && installedDigest !== metadata.digest) {
      const priorRevision = /source-revision="([0-9a-f]{40})"/.exec(bounds.begin)?.[1];
      if (!previousCanonical || !priorRevision || installedDigest !== sha256(previousCanonical)) {
        throw new ManagedPolicyError('foreign-managed-digest', `target digest ${installedDigest} differs from canonical ${metadata.digest}`);
      }
      const prior = checkManagedPolicy(target, previousCanonical, priorRevision);
      if (prior.metadata.policyId !== metadata.policyId) {
        throw new ManagedPolicyError('foreign-managed-digest', 'previous policy identity differs from canonical');
      }
    }
  }
  const block = renderManagedBlock(canonical, metadata);
  const content = bounds
    ? target.slice(0, bounds.start) + block + target.slice(bounds.end)
    : target + (target.endsWith('\n') || target.length === 0 ? '' : '\n') + block + '\n';
  return { metadata, content, block, changed: content !== target };
}

export function checkManagedPolicy(target: string, canonical: string, sourceRevision: string): Projection {
  const metadata = canonicalMetadata(canonical, sourceRevision);
  const bounds = existingBounds(target);
  if (!bounds) throw new ManagedPolicyError('missing-managed-block', 'target has no managed-policy block');
  const installedDigest = digestFromBegin(bounds.begin);
  if (!installedDigest) throw new ManagedPolicyError('missing-managed-digest', 'managed-policy block has no digest metadata');
  if (installedDigest !== metadata.digest) {
    throw new ManagedPolicyError('foreign-managed-digest', `target digest ${installedDigest} differs from canonical ${metadata.digest}`);
  }
  const expected = renderManagedBlock(canonical, metadata);
  const actual = target.slice(bounds.start, bounds.end);
  if (actual !== expected) throw new ManagedPolicyError('managed-block-drift', 'managed-policy block content or metadata has drifted');
  return { metadata, content: target, block: actual, changed: false };
}

function gitBytes(root: string, ...args: string[]): Buffer {
  const env = { ...process.env };
  for (const key of Object.keys(env)) if (key.startsWith('GIT_')) delete env[key];
  const run = spawnSync('git', ['--no-replace-objects', '-C', root, ...args], {
    env: { ...env, GIT_OPTIONAL_LOCKS: '0', GIT_NO_LAZY_FETCH: '1' },
    timeout: 10_000, maxBuffer: 4 * 1024 * 1024,
  });
  if (run.error || run.status !== 0) throw new ManagedPolicyError('invalid-source-root', 'cannot read selected Git snapshot');
  return run.stdout;
}

export function verifySourceRevision(sourceRoot: string, expectedRevision: string): void {
  if (!sourceRoot) throw new ManagedPolicyError('explicit-source-required', '--source-root is required');
  const top = gitBytes(sourceRoot, 'rev-parse', '--show-toplevel').toString().replace(/\n$/, '');
  if (realpathSync(top) !== realpathSync(sourceRoot)) {
    throw new ManagedPolicyError('invalid-source-root', 'select the checkout root');
  }
  const actual = gitBytes(sourceRoot, 'rev-parse', '--verify', 'HEAD^{commit}').toString().trim();
  if (actual !== expectedRevision) {
    throw new ManagedPolicyError('source-revision-mismatch', 'checkout does not match the selected revision');
  }
}

function committedPolicy(root: string, revision: string, path: string): string {
  const mismatch = new ManagedPolicyError('canonical-source-mismatch', 'canonical policy must match the selected Git snapshot');
  const name = relative(realpathSync(root), realpathSync(path));
  if (!name || name === '..' || name.startsWith('..' + sep) || isAbsolute(name)) throw mismatch;
  const canonical = policyText(path);
  let blob: Buffer;
  try {
    blob = gitBytes(root, 'cat-file', 'blob', revision + ':' + name.split(sep).join('/'));
  } catch {
    throw mismatch;
  }
  if (!blob.equals(Buffer.from(canonical))) throw mismatch;
  return canonical;
}

function installPolicy(output: string, inputs: string[], projection: Projection, inPlace: boolean): void {
  const current = lstatSync(output, { throwIfNoEntry: false });
  if (current) {
    if (!current.isFile() || current.nlink !== 1 || inputs.some(input => {
      const stat = lstatSync(input);
      return stat.dev === current.dev && stat.ino === current.ino;
    })) throw new ManagedPolicyError('unsafe-policy-output', 'destination must be independent of policy inputs');
    if (inPlace && !projection.changed) return;
  }
  const temporary = join(dirname(output), '.managed-policy-' + randomUUID());
  const fd = openSync(temporary, 'wx', 0o600);
  try {
    try {
      writeFileSync(fd, projection.content);
      if (current) fchmodSync(fd, current.mode & 0o777);
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    renameSync(temporary, output);
  } catch (error) {
    rmSync(temporary, { force: true });
    throw error;
  }
}

type CliOptions = Record<string, string | boolean>;

function parseArgs(args: string[]): { mode: string; options: CliOptions } {
  const [mode = '', ...rest] = args;
  if (!['check', 'render', 'install'].includes(mode)) {
    throw new ManagedPolicyError('invalid-mode', 'usage: manage-policy-blocks.ts <check|render|install> --canonical FILE --target FILE --source-root DIR --expected-revision SHA [--previous-canonical FILE] [--output FILE] [--json]');
  }
  const options: CliOptions = {};
  for (let index = 0; index < rest.length; index += 1) {
    const arg = rest[index];
    if (!arg || !arg.startsWith('--')) throw new ManagedPolicyError('invalid-arguments', `unexpected argument: ${arg}`);
    const key = arg.slice(2);
    if (!['canonical', 'target', 'source-root', 'expected-revision', 'previous-canonical', 'output', 'json', 'in-place'].includes(key)
        || Object.hasOwn(options, key)) {
      throw new ManagedPolicyError('invalid-arguments', 'unknown or duplicate option: ' + arg);
    }
    if (key === 'json' || key === 'in-place') options[key] = true;
    else {
      const value = rest[++index];
      if (!value || value.startsWith('--')) throw new ManagedPolicyError('invalid-arguments', `${arg} requires a value`);
      options[key] = value;
    }
  }
  if (options['in-place'] && options.output) {
    throw new ManagedPolicyError('invalid-arguments', 'choose either --in-place or --output');
  }
  return { mode, options };
}

function required(options: CliOptions, key: string): string {
  const value = options[key];
  if (typeof value !== 'string') throw new ManagedPolicyError('invalid-arguments', `--${key} is required`);
  return value;
}

function runCli(args: string[]): number {
  let json = args.includes('--json');
  try {
    const { mode, options } = parseArgs(args);
    json = options.json === true;
    const canonicalPath = resolve(required(options, 'canonical'));
    const targetPath = resolve(required(options, 'target'));
    const sourceRoot = resolve(required(options, 'source-root'));
    const expectedRevision = required(options, 'expected-revision');
    verifySourceRevision(sourceRoot, expectedRevision);
    const canonical = committedPolicy(sourceRoot, expectedRevision, canonicalPath);
    const target = policyText(targetPath);
    const policySourceRevision = canonicalSourceRevision(canonical);
    const previousCanonical = typeof options['previous-canonical'] === 'string'
      ? policyText(resolve(options['previous-canonical'])) : undefined;
    const projection = mode === 'check'
      ? checkManagedPolicy(target, canonical, policySourceRevision)
      : projectManagedPolicy(target, canonical, policySourceRevision, previousCanonical);
    let output: string | null = null;
    if (mode === 'install') {
      output = options['in-place'] === true ? targetPath : resolve(required(options, 'output'));
      const inputs = [canonicalPath];
      if (typeof options['previous-canonical'] === 'string') inputs.push(resolve(options['previous-canonical']));
      if (!options['in-place']) inputs.push(targetPath);
      installPolicy(output, inputs, projection, options['in-place'] === true);
    }
    const receipt = {
      ok: true,
      mode,
      policyId: projection.metadata.policyId,
      version: projection.metadata.version,
      digest: `sha256:${projection.metadata.digest}`,
      sourceRoot,
      sourceRevision: projection.metadata.sourceRevision,
      selectedSourceRevision: expectedRevision,
      target: targetPath,
      output,
      changed: projection.changed,
      rendered: mode === 'render' ? projection.content : undefined,
    };
    process.stdout.write(json ? `${JSON.stringify(receipt)}\n` : mode === 'render' ? projection.content : `${mode}: ok\n`);
    return 0;
  } catch (error) {
    const managed = error instanceof ManagedPolicyError ? error : new ManagedPolicyError('unexpected-error', error instanceof Error ? error.message : String(error));
    const receipt = { ok: false, classification: managed.classification, message: managed.message };
    process.stderr.write(json ? `${JSON.stringify(receipt)}\n` : `${managed.classification}: ${managed.message}\n`);
    return 1;
  }
}

if (isCliEntrypoint(import.meta.url)) process.exitCode = runCli(process.argv.slice(2));

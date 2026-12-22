#!/usr/bin/env node
// Verify only the shared policy projection. Each client may add local guidance.
// --ci preserves the default skip for absent files. --require-all needs all four.
// --fix repairs a single recognized block in a regular file. --json emits a report.
// --installed-root <path> selects the home directory for offline verification.
import { createHash, randomUUID } from 'node:crypto';
import {
  chmodSync, closeSync, constants, fstatSync, lstatSync, openSync, readFileSync, realpathSync,
  renameSync, rmSync, statSync, writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { registerPluginModules } from './lib/plugin-typescript.mjs';
import { validateSchemaInstance } from './lib/schema-instance.mjs';

const hooks = registerPluginModules(import.meta.url, ['./manage-policy-blocks.ts', './cli-entrypoint.ts']);
const { canonicalMetadata, canonicalSourceRevision, managedPolicyRegion, ManagedPolicyError, renderManagedBlock } =
  await import('./manage-policy-blocks.ts').finally(() => hooks.deregister());

const root = join(import.meta.dirname, '..');
const homes = ['.claude/CLAUDE.md', '.codex/AGENTS.md', '.gemini/GEMINI.md', '.config/opencode/AGENTS.md'];
const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
class InvalidPolicyFile extends Error {}

function read(path) {
  if (!statSync(path).isFile()) throw new InvalidPolicyFile('Expected a regular input file: ' + path);
  // A link may change between stat and open. Never wait for a FIFO writer.
  const fd = openSync(path, constants.O_RDONLY | (constants.O_NONBLOCK ?? 0));
  try {
    if (!fstatSync(fd).isFile()) throw new InvalidPolicyFile('Expected a regular input file: ' + path);
    return utf8.decode(readFileSync(fd));
  } finally {
    closeSync(fd);
  }
}

function inspect(text, id) {
  try {
    const region = managedPolicyRegion(text, id);
    if (region?.digest) return {
      block: text.slice(region.start, region.end),
      digest: 'sha256:' + region.digest,
      index: region.start,
    };
  } catch (error) {
    if (!(error instanceof ManagedPolicyError)) throw error;
  }
}

function canonicalProjection() {
  const config = JSON.parse(read(join(root, 'config/instruction-targets.json')));
  const schema = JSON.parse(read(join(root, 'schemas/instruction-targets.schema.json')));
  const errors = validateSchemaInstance(schema, config);
  if (errors.length) throw new Error('Invalid instruction targets ' + errors.join(', '));
  const policy = config.canonicalPolicy;
  const source = read(join(root, policy.sourcePath));
  const metadata = canonicalMetadata(source, canonicalSourceRevision(source));
  const digest = 'sha256:' + metadata.digest;
  const core = source.match(/^> (.+)$/m)?.[1];
  if (!core || !source.includes('\n## Interpretation boundary\n\n') ||
      metadata.policyId !== policy.policyId || metadata.version !== policy.policyVersion ||
      digest !== policy.sourceDigest || config.targets.some(target => target.canonicalSourceDigest !== digest)) {
    throw new Error('Inconsistent canonical policy metadata or target digest');
  }
  const hash = createHash('sha256').update(core).digest('hex');
  if (policy.coreDigest !== 'sha256:' + hash || !source.startsWith('---\n') ||
      !source.split('\n---\n')[0].split('\n').includes('core_digest: ' + hash)) {
    throw new Error('Inconsistent compact policy digest');
  }
  const block = renderManagedBlock(source, metadata);
  for (const file of ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md', 'CODEX.md']) {
    if (inspect(read(join(root, file)), policy.policyId)?.block !== block) {
      throw new Error('Inconsistent repository projection in ' + file);
    }
  }
  return { id: policy.policyId, block, digest };
}

function checkHome(base, file, projection, fix, previous) {
  const path = join(base, file);
  const stat = lstatSync(path, { throwIfNoEntry: false });
  if (!stat) return { path, status: 'absent' };
  const canonical = projection.digest;
  const drift = (reason, installed = null) => ({ path, status: 'drift', installed, canonical, reason });
  if (!stat.isFile() && !stat.isSymbolicLink()) return drift('expected an instruction file');
  let content;
  try {
    content = read(path);
  } catch (error) {
    if (error instanceof InvalidPolicyFile || ['ENOENT', 'ENOTDIR', 'ELOOP'].includes(error.code)) {
      return drift('instruction path does not resolve to a regular file');
    }
    throw error;
  }
  const found = inspect(content, projection.id);
  if (!found) return drift('missing, duplicate, foreign or malformed policy block');
  if (found.block === projection.block) return { path, status: 'ok', digest: found.digest };
  if (!fix) return drift('policy content or metadata differs', found.digest);
  if (found.digest !== canonical && found.block !== previous) {
    return drift('different digest needs the exact previous canonical source', found.digest);
  }
  if (!stat.isFile() || stat.nlink !== 1 || realpathSync(dirname(path)) !== join(realpathSync(base), dirname(file))) {
    return drift('cannot repair a redirected or shared file', found.digest);
  }
  const next = content.slice(0, found.index) + projection.block + content.slice(found.index + found.block.length);
  const temporary = path + '.' + randomUUID();
  try {
    writeFileSync(temporary, next, { flag: 'wx', mode: 0o600 });
    chmodSync(temporary, stat.mode & 0o777);
    if (read(path) !== content) return drift('file changed during verification');
    renameSync(temporary, path);
    if (read(path) !== next) throw new Error('Repair verification failed for ' + path);
  } finally {
    rmSync(temporary, { force: true });
  }
  return { path, status: 'fixed', from: found.digest, to: canonical };
}

function main() {
  const flag = { type: 'boolean' };
  const { values } = parseArgs({ options: {
    'previous-canonical': { type: 'string' }, json: flag, ci: flag, fix: flag, 'require-all': flag, 'installed-root': { type: 'string', multiple: true },
  } });
  const roots = values['installed-root'];
  if (roots && (roots.length !== 1 || !roots[0].trim())) throw new Error('Specify one installed root');
  const base = resolve(roots?.[0] ?? homedir());
  const projection = canonicalProjection();
  let previous;
  if (values['previous-canonical'] !== undefined) {
    if (!values.fix) throw new Error('--previous-canonical requires --fix');
    const prior = read(values['previous-canonical']);
    const metadata = canonicalMetadata(prior, canonicalSourceRevision(prior));
    if (metadata.policyId !== projection.id) throw new Error('Different previous policy identity');
    previous = renderManagedBlock(prior, metadata);
  }
  const results = homes.map(file => checkHome(base, file, projection, values.fix, previous));
  const count = status => results.filter(home => home.status === status).length;
  const summary = {
    present: results.length - count('absent'), ok: count('ok'), drift: count('drift'),
    fixed: count('fixed'), absent: count('absent'),
  };
  if (values.json) {
    const meta = { repo: root, generated_at: new Date().toISOString(), canonical_digest: projection.digest };
    console.log(JSON.stringify({ meta, homes: results, summary }));
  }
  for (const home of results) console.error(home.status, home.path, home.reason ?? '');
  const failed = summary.drift > 0 || (values['require-all'] && summary.absent > 0);
  console.error(`global-homes-policy ${summary.ok + summary.fixed}/${summary.present} present homes match, ${summary.fixed} fixed, ${summary.absent} absent`);
  return failed ? 1 : 0;
}

try {
  process.exitCode = main();
} catch (error) {
  console.error('global-homes-policy', error.message);
  process.exitCode = 2;
}

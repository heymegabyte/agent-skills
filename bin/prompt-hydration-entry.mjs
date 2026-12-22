#!/usr/bin/env node
/** Explicit Prompt Hydration entry wrapper for harnesses without native prompt interception. */
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { isDeepStrictEqual, parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { evaluateMaintenanceAdmission } from './maintenance-recursion.mjs';
import { registerPluginModules } from './lib/plugin-typescript.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const supported = new Set(['claude', 'codex', 'gemini', 'opencode', 'paperclip', 'openclaw', 'coordinator', 'worker']);
function parseOptions() {
  try {
    const option = { type: 'string' };
    const { values, tokens } = parseArgs({
      options: { harness: option, 'pipeline-adapters': option, 'pipeline-input': option },
      tokens: true,
    });
    const names = tokens.filter(token => token.kind === 'option').map(token => token.name);
    if (new Set(names).size === names.length) return values;
  } catch {
    // Keep malformed command-line values out of the diagnostic.
  }
  process.stderr.write('Prompt Hydration wrapper requires unique, recognized options with values.\n');
  process.exit(2);
}

const { harness, 'pipeline-adapters': pipelineAdapters, 'pipeline-input': pipelineInput } = parseOptions();
if ((pipelineAdapters !== undefined || pipelineInput !== undefined) &&
  (!pipelineAdapters?.trim() || !pipelineInput?.trim() ||
    pipelineAdapters.startsWith('--') || pipelineInput.startsWith('--'))) {
  process.stderr.write('Governed execution requires both --pipeline-adapters and --pipeline-input.\n');
  process.exit(2);
}

if (!supported.has(harness)) {
  process.stderr.write(`Prompt Hydration wrapper requires --harness ${[...supported].join('|')}\n`);
  process.exit(2);
}

let input;
try {
  let raw = '';
  const decoder = new TextDecoder('utf-8', { fatal: true });
  for await (const chunk of process.stdin) raw += decoder.decode(chunk, { stream: true });
  raw += decoder.decode();
  input = JSON.parse(raw || '{}');
} catch {
  process.stderr.write('Prompt Hydration wrapper rejected invalid JSON.\n');
  process.exit(1);
}

const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
if (!record(input) || (input.cwd !== undefined && (typeof input.cwd !== 'string' || !input.cwd.trim())) ||
  (input.maintenance != null && !record(input.maintenance))) {
  process.stderr.write('Prompt Hydration wrapper requires a valid request object.\n');
  process.exit(1);
}

const prompt = typeof input.prompt === 'string' ? input.prompt : '';
const cwd = input.cwd ?? process.cwd();
if (!prompt.trim()) {
  process.stderr.write('Prompt Hydration wrapper requires a non-empty prompt.\n');
  process.exit(1);
}

const admission = evaluateMaintenanceAdmission(input.maintenance ?? {}, process.env.MAINTENANCE_TRIGGER_IDENTITY || '');
if (!admission.admitted && admission.reason === 'equivalent-trigger-covered') {
  process.stdout.write(`${JSON.stringify({
    schemaVersion: '1.0.0', harness, support: 'explicit-wrapper', nativePromptHook: false,
    status: 'suppressed-recursive-maintenance', maintenance: admission,
  })}\n`);
  process.exit(0);
}
if (!admission.admitted && admission.reason === 'invalid-maintenance') {
  process.stderr.write('Prompt Hydration wrapper rejected invalid maintenance metadata.\n');
  process.exit(1);
}
if (!admission.admitted && admission.reason === 'recursion-depth-exceeded') {
  process.stderr.write('Prompt Hydration wrapper rejected excessive maintenance recursion depth.\n');
  process.exit(1);
}

// Match the hydrator's nearest checkout marker, including invocation from a subdirectory.
function expectedCheckout(start) {
  let current = resolve(start);
  while (dirname(current) !== current) {
    if (existsSync(join(current, '.git')) || existsSync(join(current, 'AGENTS.md'))) return current;
    current = dirname(current);
  }
  return resolve(start);
}

async function validHydration(result, schema) {
  // Installed TypeScript dependencies need the package's loader. Source checkouts
  // can use Node's native type stripping without an experimental loader warning.
  const hooks = import.meta.url.includes('/node_modules/')
    ? registerPluginModules(import.meta.url, ['validate-schema-instance.ts']) : undefined;
  try {
    const { validateSchemaInstance } = await import('./validate-schema-instance.ts');
    if (validateSchemaInstance(schema, result).length) return false;
  } finally {
    hooks?.deregister();
  }
  if (result.originalRequest !== prompt || result.checkout !== expectedCheckout(cwd) ||
      (result.executionMode === 'focused-swarm') !== (result.focusedPlan !== null)) return false;
  const dimensions = schema.properties.coverageMatrix.items.properties.dimension.enum;
  const matrix = result.coverageMatrix;
  if (matrix.length !== dimensions.length || new Set(matrix.map(row => row.dimension)).size !== dimensions.length ||
      matrix.some(row => !row.basis.trim() || row.gaps.some(gap => !gap.trim()) ||
        (row.applicability === 'applicable') !== (row.gaps.length > 0))) return false;
  const ids = new Set(result.evidence.map(item => item.id));
  const outcome = result.intendedOutcome;
  const provenance = result.evidence.map(({ id, provenance, status }) => ({ evidenceId: id, provenance, status }));
  if (!ids.size || ids.size !== result.evidence.length || !isDeepStrictEqual(provenance, outcome.evidenceProvenance)) return false;
  const decisions = [...matrix, ...outcome.usersAndRoles, ...outcome.journeys, ...outcome.acceptanceCriteria,
    ...outcome.applicabilityDecisions, ...result.assumptionLedger, ...result.domainInventory.mcpCatalog.requirements,
    ...Object.values(result.focusedPlan ?? {}), ...(result.correction ? [result.correction] : [])];
  return decisions.every(row => Array.isArray(row.evidenceIds) && row.evidenceIds.length &&
    row.evidenceIds.every(id => ids.has(id)));
}

let failure = 'Hydration process failed';
try {
  const output = execFileSync(process.execPath, [
    join(root, 'bin', 'emdash-hydrate-prompt.mjs'),
    '--prompt-stdin', '--checkout', cwd, '--format', 'json',
  ], {
    input: prompt,
    stdio: 'pipe',
    timeout: 15_000,
    maxBuffer: 4_000_000,
    env: { ...process.env, NODE_NO_WARNINGS: '1', PROMPT_HYDRATION_ACTIVE: '1' },
  });
  failure = 'Invalid hydration result';
  const hydrated = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(output));
  const schema = JSON.parse(readFileSync(join(root, 'schemas', 'hydrated-prompt.schema.json'), 'utf8'));
  if (!await validHydration(hydrated, schema)) throw new Error(failure);
  failure = 'Governed handoff failed';
  if (pipelineAdapters && pipelineInput) {
    let serialized, request;
    try {
      serialized = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(pipelineInput));
      request = JSON.parse(serialized);
    } catch {
      failure = 'Expected readable UTF-8 pipeline JSON';
      throw new Error(failure);
    }
    if (!record(request) || request.prompt !== prompt || typeof request.checkout !== 'string'
      || realpathSync(request.checkout) !== realpathSync(hydrated.checkout)) {
      failure = 'Governed pipeline input must match the hydrated prompt and checkout';
      throw new Error(failure);
    }
    const child = spawn('bun', [
      join(root, 'bin', 'evidence-gated-orchestrator.ts'),
      '--adapters', realpathSync(pipelineAdapters), '--input', '-',
    ], { stdio: ['pipe', 'inherit', 'inherit'] });
    const status = await new Promise((resolveStatus, reject) => {
      child.once('error', reject);
      child.once('close', (code) => resolveStatus(code ?? 2));
      child.stdin.once('error', (error) => {
        if (error.code !== 'EPIPE') reject(error);
      });
      child.stdin.end(serialized);
    });
    process.exitCode = status;
  } else {
    process.stdout.write(`${JSON.stringify({
      schemaVersion: '1.0.0', harness, support: 'explicit-wrapper', nativePromptHook: false,
      status: 'hydrated', stage: hydrated.stage, hydrationId: hydrated.hydrationId,
      route: hydrated.route, focusedPlan: hydrated.focusedPlan, coverageMatrix: hydrated.coverageMatrix,
      maintenance: admission.triggerId ? { ...admission, coveredIdentities: [...new Set([...admission.covered, admission.identity])] } : null,
    })}\n`);
  }
} catch {
  process.stderr.write(`Prompt Hydration wrapper failed closed: ${failure}\n`);
  process.exitCode = 1;
}

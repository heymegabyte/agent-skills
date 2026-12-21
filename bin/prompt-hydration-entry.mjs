#!/usr/bin/env node
/** Explicit Prompt Hydration entry wrapper for harnesses without native prompt interception. */
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { evaluateMaintenanceAdmission } from './maintenance-recursion.mjs';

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
if (!admission.admitted && admission.reason === 'recursion-depth-exceeded') {
  process.stderr.write('Prompt Hydration wrapper rejected excessive maintenance recursion depth.\n');
  process.exit(1);
}

try {
  const output = execFileSync(process.execPath, [
    join(root, 'bin', 'emdash-hydrate-prompt.mjs'),
    '--prompt-stdin', '--checkout', cwd, '--format', 'json',
  ], {
    input: prompt,
    encoding: 'utf8',
    timeout: 15_000,
    maxBuffer: 4_000_000,
    env: { ...process.env, NODE_NO_WARNINGS: '1', PROMPT_HYDRATION_ACTIVE: '1' },
  });
  const hydrated = JSON.parse(output);
  const schema = JSON.parse(readFileSync(join(root, 'schemas', 'hydrated-prompt.schema.json'), 'utf8'));
  const fields = schema.properties;
  const dimensions = fields.coverageMatrix.items.properties.dimension.enum;
  if (!record(hydrated) || hydrated.schemaVersion !== fields.schemaVersion.const ||
    hydrated.stage !== fields.stage.const || hydrated.stageOrder !== fields.stageOrder.const ||
    hydrated.originalRequest !== prompt || typeof hydrated.hydrationId !== 'string' ||
    !new RegExp(fields.hydrationId.pattern).test(hydrated.hydrationId) ||
    !fields.route.enum.includes(hydrated.route) ||
    !Array.isArray(hydrated.coverageMatrix) || hydrated.coverageMatrix.length !== dimensions.length ||
    !dimensions.every(key => hydrated.coverageMatrix.some(row => row?.dimension === key)) ||
    (hydrated.focusedPlan !== null && (!record(hydrated.focusedPlan) ||
      !schema.$defs.focusedPlan.required.every(key => record(hydrated.focusedPlan[key]))))) {
    throw new Error('Invalid hydration result');
  }
  if (pipelineAdapters && pipelineInput) {
    let serialized, request;
    try {
      serialized = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(pipelineInput));
      request = JSON.parse(serialized);
    } catch {
      throw new Error('Expected readable UTF-8 pipeline JSON');
    }
    if (!record(request) || request.prompt !== prompt || typeof request.checkout !== 'string'
      || realpathSync(request.checkout) !== realpathSync(cwd)) {
      throw new Error('Governed pipeline input must match the hydrated prompt and checkout');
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
} catch (error) {
  const reason = error instanceof Error ? error.message.slice(0, 300) : 'unknown failure';
  process.stderr.write(`Prompt Hydration wrapper failed closed: ${reason}\n`);
  process.exit(1);
}

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { computeEffortEscalationPlan as plan } from '../bin/effort-escalator.ts';

const standalone = new URL('../bin/effort-escalator.ts', import.meta.url);
const fleet = new URL('../control-plane/openclaw-fleet/', import.meta.url);
const source = readFileSync(new URL('cli.ts', fleet), 'utf8');
const shipped = readFileSync(new URL('cli.mjs', fleet), 'utf8');
const block = (s) => s.slice(s.indexOf('const FRONTIER_DEEP_RE'), s.indexOf('const MAX_EVENTS')).trim();
const runtime = await import('data:text/javascript,' + encodeURIComponent(
  block(shipped) + '\nexport { computeEffortEscalationPlan as plan };',
));

test('fleet projection matches the standalone source and shipped runtime', () => {
  const canonical = readFileSync(standalone, 'utf8').split('if (isCliEntrypoint(import.meta))')[0];
  const contract = canonical.slice(canonical.indexOf('export type ExecutionProfileTier'));
  const projection = source.slice(source.indexOf('export type ExecutionProfileTier'), source.indexOf('const MAX_EVENTS'));
  assert.equal(projection.trim(), contract.replace('export function', 'function').trim());
  assert.equal(block(shipped), stripTypeScriptTypes(block(source)));
});

const timer = { PAPERCLIP_WAKE_REASON: 'HEARTBEAT_TIMER' };
const fast = { PAPERCLIP_FORCE_THROUGHPUT: '1' };
const both = { ...fast, PAPERCLIP_FORCE_FRONTIER: '1' };
const cases = [
  ['format design.md for review', {}, 'frontier_deep', 'codex'],
  ['summarize threat model', fast, 'frontier_deep', 'claude'],
  ['lint openspec/changes/', timer, 'frontier_deep', 'claude'],
  ['format README', both, 'frontier_deep', 'claude'],
  ['format design-rubric scores', fast, 'standard', 'gemini'],
  ['multimodal judgment', timer, 'standard', 'gemini'],
  ['summarize adversarial review', timer, 'frontier_deep', 'codex'],
  ['format Figma output', fast, 'standard', 'gemini'],
  ['visual QA and lint', timer, 'standard', 'gemini'],
  ['summarize screenshot review', {}, 'standard', 'gemini'],
  ['visual diff of design.md', {}, 'frontier_deep', 'gemini'],
  ['format rendered-UI critique', {}, 'standard', 'gemini'],
  ['lint'.padEnd(31999), {}, 'throughput_fast', 'opencode'],
  ['lint'.padEnd(32000), {}, 'standard', 'opencode'],
  ['a'.repeat(64000), timer, 'throughput_fast', 'opencode'],
  ['a'.repeat(63999) + '🌐', fast, 'frontier_deep', 'claude'],
  ['a'.repeat(64001), timer, 'frontier_deep', 'claude'],
  ['update fixtures', {}, 'standard', 'opencode'],
  ['summarize changelog', {}, 'throughput_fast', 'opencode'],
  ['check fixtures', { PAPERCLIP_WAKE_REASON: 'routine_trigger' }, 'throughput_fast', 'opencode'],
  ['check fixtures', { PAPERCLIP_WAKE_REASON: 'scheduled_routine' }, 'throughput_fast', 'opencode'],
];
for (const [prompt, env, tier, harness] of cases) {
  test(tier + ' / ' + harness + ' / ' + prompt.slice(0, 32).trim() + ' / ' + prompt.length + JSON.stringify(env), () => {
    const result = plan(prompt, env);
    assert.equal(result.tier, tier);
    assert.equal(result.recommendedHarness, harness);
    if (harness !== 'opencode') assert.equal(result.taskTier, 'frontier');
    assert.deepEqual(runtime.plan(prompt, env), result);
  });
}

test('standalone command combines arguments into one plan', () => {
  const args = ['review the threat model', 'and format the report'];
  const output = execFileSync(process.execPath, [fileURLToPath(standalone), ...args], {
    env: {}, timeout: 10000, encoding: 'utf8',
  });
  assert.deepEqual(JSON.parse(output), runtime.plan(args.join(' '), {}));
});

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import {
  buildGreenfieldCascade,
  hydratePrompt,
  writeOpenSpecFixture,
  type HydrationResearchReceiptInput,
} from '../bin/prompt-hydrator.ts';

const hash = (text: string) => createHash('sha256').update(text).digest('hex');

function project(t: TestContext) {
  const checkout = mkdtempSync(join(tmpdir(), 'review-budget-'));
  t.after(() => rmSync(checkout, { force: true, recursive: true }));
  const prompt = 'You are explicitly assigned the architect. Clone Notion';
  const now = '2026-11-14T12:00:00Z';
  writeFileSync(join(checkout, 'AGENTS.md'), 'Use synthetic fixtures only.');
  writeFileSync(join(checkout, 'package.json'), '{"dependencies":{"example":"1.0.0"}}');
  writeFileSync(join(checkout, 'wrangler.jsonc'), '{}');
  const domains = [
    'openspec-and-architecture',
    'implementation-and-tests',
    'dependency-documentation',
    'market-and-users',
    'competitors-and-alternatives',
    'operations-and-cloudflare',
    'shared-platform-ownership',
  ] as const;
  const researchReceipts: HydrationResearchReceiptInput[] = domains.map((domain) => {
    const path = domain + '.md';
    const summary = 'Fixture review for ' + domain;
    writeFileSync(join(checkout, path), summary);
    return {
      kind: 'primary-source',
      source: 'https://example.org/' + domain,
      sourceVersion: '1',
      observedAt: now,
      decisionImpact: 'Defines scope',
      summary,
      relevantPaths: [path],
      review: { domain, requestSha256: hash(prompt), files: [{ path, sha256: hash(summary) }] },
    };
  });
  return { checkout, prompt, now, researchReceipts };
}

test('one domain cannot consume the review budget or hide invalid evidence', async (t) => {
  const input = project(t);
  const extras = Array.from({ length: 12 }, (_, i) => ({
    ...input.researchReceipts[0],
    source: 'https://example.org/extra/' + i,
  }));
  const researchReceipts = [...extras, ...input.researchReceipts];
  const result = await hydratePrompt({ ...input, researchReceipts });
  assert.equal(result.researchReceipts.length, 12);
  assert.equal(result.decisionReadiness.architectureReady, true);
  const replay = await hydratePrompt({ ...input, researchReceipts: result.researchReceipts });
  assert.equal(replay.hydrationId, result.hydrationId);
  assert.ok(buildGreenfieldCascade(result, input.now).architectureAuthorized);
  const partial = await hydratePrompt({
    ...input,
    researchReceipts: researchReceipts.slice(0, -1),
  });
  assert.equal(partial.decisionReadiness.architectureReady, false);
  writeFileSync(join(input.checkout, 'shared-platform-ownership.md'), 'changed');
  await assert.rejects(hydratePrompt({ ...input, researchReceipts }), /artifact/);
});

function checkGraph(nodes: Array<{ id: string; dependencies: string[] }>) {
  const pending = new Set(nodes.map((node) => node.id));
  assert.equal(pending.size, nodes.length);
  for (const node of nodes) {
    for (const id of node.dependencies) assert.ok(pending.has(id), 'missing dependency ' + id);
  }
  while (pending.size) {
    const before = pending.size;
    for (const node of nodes) {
      if (node.dependencies.every((id) => !pending.has(id))) pending.delete(node.id);
    }
    assert.ok(pending.size < before, 'dependency cycle');
  }
}

test('capabilities, research prompts and implementation tasks have schedulable graphs', async (t) => {
  const input = project(t);
  const cascade = buildGreenfieldCascade(await hydratePrompt(input), input.now);
  checkGraph(cascade.capabilities);
  checkGraph(cascade.researchPrompts);
  checkGraph(
    cascade.implementationQueue.map(({ id, dependsOn }) => ({ id, dependencies: dependsOn })),
  );
  const tasks = new Map(cascade.implementationQueue.map((task) => [task.workflowId, task]));
  for (const workflow of cascade.workflows) {
    const capability = cascade.capabilities.find((c) => c.id === workflow.capabilityId)!;
    const expected = cascade.workflows
      .filter((w) => capability.dependencies.includes(w.capabilityId))
      .map((w) => tasks.get(w.id)!.id);
    assert.deepEqual(tasks.get(workflow.id)!.dependsOn.toSorted(), expected.toSorted());
  }
});

test('every scenario maps to an exported check for its workflow', async (t) => {
  const input = project(t);
  const cascade = buildGreenfieldCascade(await hydratePrompt(input), input.now);
  const checks = new Map(cascade.verificationQueue.map((check) => [check.id, check]));
  const traces = new Map(cascade.traceability.map((trace) => [trace.scenarioId, trace]));
  assert.equal(checks.size, cascade.workflows.length * 2);
  assert.equal(traces.size, cascade.scenarios.length);
  for (const scenario of cascade.scenarios) {
    const trace = traces.get(scenario.id)!;
    const check = checks.get(trace.verificationId);
    assert.equal(check?.workflowId, scenario.workflowId);
    assert.equal(check?.channel, scenario.name.endsWith(': golden path') ? 'browser' : 'api');
  }
  const out = join(input.checkout, 'out');
  writeOpenSpecFixture(cascade, out);
  for (const [file, expected] of [
    ['verification-queue', cascade.verificationQueue],
    ['implementation-queue', cascade.implementationQueue],
    ['traceability', cascade.traceability],
  ] as const) {
    assert.deepEqual(JSON.parse(readFileSync(join(out, file + '.json'), 'utf8')), expected);
  }
});

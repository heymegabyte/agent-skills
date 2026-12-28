import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash } from 'node:crypto';
import { mkdtempSync, writeFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  hydratePrompt,
  buildGreenfieldCascade,
  type HydrationResearchReceiptInput,
} from '../bin/prompt-hydrator.ts';

const now = '2026-11-15T12:00:00Z';
const prompt = 'You are explicitly assigned the architect. Clone Notion';
const receipt: HydrationResearchReceiptInput = {
  kind: 'primary-source',
  source: 'https://example.org/spec',
  sourceVersion: '1',
  observedAt: now,
  summary: 'Recorded finding',
  decisionImpact: 'Changes acceptance criteria',
  relevantPaths: [],
};
function project(t: { after: (cleanup: () => void) => void }) {
  const checkout = mkdtempSync(join(tmpdir(), 'evidence-'));
  t.after(() => rmSync(checkout, { recursive: true, force: true }));
  writeFileSync(join(checkout, 'AGENTS.md'), 'Read the project requirements.');
  return { checkout, now, prompt };
}
test('bare domain labels and mutable gate flags cannot authorize a cascade', async (t) => {
  const result = await hydratePrompt({
    ...project(t),
    architectAssignmentEvidence: 'assigned',
    verifiedDecisionDomains: [
      'openspec-and-architecture',
      'implementation-and-tests',
      'shared-platform-ownership',
      'market-and-users',
      'competitors-and-alternatives',
    ],
  });
  assert.equal(result.decisionReadiness.architectureReady, false);
  result.decisionReadiness.architectureReady = true;
  result.decisionReadiness.architectAssignmentVerified = true;
  assert.throws(() => buildGreenfieldCascade(result));
});
test('content and scope affect receipt identity and duplicates cannot consume the source budget', async (t) => {
  const input = project(t);
  const updated = { ...receipt, summary: 'Updated finding' };
  const result = await hydratePrompt({
    ...input,
    researchReceipts: [...Array(12).fill(receipt), updated],
  });
  assert.equal(result.researchReceipts.length, 2);
  assert.notEqual(result.researchReceipts[0].receiptId, result.researchReceipts[1].receiptId);
});
const hash = (body: string) => createHash('sha256').update(body).digest('hex');
test('receipt metadata, dates and relative paths are checked at runtime', async (t) => {
  const input = project(t);
  for (const bad of [
    { observedAt: '2026-11-14' },
    { observedAt: '2026-11-15T12:06:00Z' },
    { observedAt: '2026-02-30T02:00:00Z' },
    { kind: 'repomix', source: 'repomix:', relevantPaths: ['test'] },
    { kind: 'other', source: 'repomix:bad', relevantPaths: ['test'] },
    { source: 'https://username:password@example.org/spec' },
    { relevantPaths: ['../other'] },
    { relevantPaths: ['/tmp/external'] },
    { relevantPaths: ['C:\\out'] },
    { relevantPaths: ['src//missing'] },
  ]) {
    await assert.rejects(
      hydratePrompt({
        ...input,
        researchReceipts: [{ ...receipt, ...bad } as HydrationResearchReceiptInput],
      }),
      (error) => error instanceof Error && !error.message.includes('username'),
    );
  }
  const reordered = Object.fromEntries(
    Object.entries(receipt).reverse(),
  ) as unknown as HydrationResearchReceiptInput;
  const one = await hydratePrompt({ ...input, researchReceipts: [receipt] });
  const two = await hydratePrompt({
    ...input,
    researchReceipts: [
      {
        ...reordered,
        observedAt: '2026-11-15T14:00:00+02:00',
        extra: 'omitted',
      } as HydrationResearchReceiptInput,
    ],
  });
  assert.deepEqual(one.researchReceipts, two.researchReceipts);
  assert.equal(one.hydrationId, two.hydrationId);
  const scoped = await hydratePrompt({
    ...input,
    researchReceipts: [{ ...receipt, relevantPaths: ['src/index.ts'] }],
  });
  assert.notEqual(one.hydrationId, scoped.hydrationId);
});
test('material risk, assignment and file discovery use a consistent gate', async (t) => {
  const input = project(t);
  writeFileSync(join(input.checkout, 'wrangler.json'), '{}');
  const result = await hydratePrompt({ ...input, prompt: 'Fix authentication' });
  assert.equal(result.decisionReadiness.materialDecision, true);
  assert.equal(result.decisionReadiness.architectureReady, false);
  assert.ok(result.decisionReadiness.blockers.some((s) => s.startsWith('architect-assignment:')));
  assert.ok(
    result.decisionReadiness.requirements.find((r) => r.domain === 'operations-and-cloudflare')
      ?.required,
  );
  const billing = await hydratePrompt({
    ...input,
    prompt: 'Implement a new customer billing workflow',
  });
  assert.ok(billing.researchDecision.maximumSources > 0);
  writeFileSync(join(input.checkout, 'package.json'), '{"dependencies":"unknown"}');
  await assert.rejects(hydratePrompt(input), /dependency/);
  writeFileSync(join(input.checkout, 'AGENTS.md'), ' '.repeat(257000));
  await assert.rejects(hydratePrompt(input), /instructions/);
});
test('an artifact cannot attest to another request, outside files or a different scope', async (t) => {
  const input = project(t);
  const sibling = project(t);
  const path = 'review.md';
  symlinkSync(join(sibling.checkout, 'AGENTS.md'), join(input.checkout, path));
  const reviewed: HydrationResearchReceiptInput = {
    ...receipt,
    relevantPaths: [path],
    review: {
      requestSha256: hash(prompt),
      domain: 'market-and-users',
      files: [{ path, sha256: hash('Read the project requirements.') }],
    },
  };
  await assert.rejects(
    hydratePrompt({ ...input, researchReceipts: [reviewed] }),
    /outside checkout/,
  );
  rmSync(join(input.checkout, path));
  writeFileSync(join(input.checkout, path), 'Read the project requirements.');
  await assert.rejects(
    hydratePrompt({ ...input, prompt: 'Clone a different product', researchReceipts: [reviewed] }),
    /request binding/,
  );
  await assert.rejects(
    hydratePrompt({ ...input, researchReceipts: [{ ...reviewed, relevantPaths: [] }] }),
    /scope/,
  );
  await assert.rejects(
    hydratePrompt({
      ...input,
      researchReceipts: [{ ...reviewed, source: 'repomix:local', kind: 'repomix' }],
    }),
    /primary-source/,
  );
});
test('CLI and API both accept a complete current review and block drift', async (t) => {
  const input = project(t);
  const observedAt = new Date().toISOString();
  const domains = [
    'market-and-users',
    'competitors-and-alternatives',
    'openspec-and-architecture',
    'implementation-and-tests',
    'shared-platform-ownership',
  ] as const;
  const researchReceipts = domains.map((domain) => {
    const path = domain + '.md',
      body = 'Test findings for ' + domain;
    writeFileSync(join(input.checkout, path), body);
    return {
      ...receipt,
      observedAt,
      source: receipt.source + '/' + domain,
      relevantPaths: [path],
      review: {
        requestSha256: hash(prompt),
        domain,
        files: [{ path, sha256: hash(body) }],
      },
    };
  });
  const file = join(input.checkout, 'review.json');
  writeFileSync(file, JSON.stringify(researchReceipts));
  const run = () =>
    spawnSync(
      process.execPath,
      [
        'bin/prompt-hydrator.ts',
        '--format',
        'json',
        '--checkout',
        input.checkout,
        '--prompt',
        prompt,
        '--decision-evidence',
        file,
      ],
      {
        encoding: 'utf8',
        env: { PATH: process.env.PATH, HOME: input.checkout },
        timeout: 30000,
        maxBuffer: 8000000,
      },
    );
  const local = await hydratePrompt({ ...input, now: observedAt, researchReceipts });
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  const parsed = JSON.parse(result.stdout);
  assert.equal(parsed.decisionReadiness.architectureReady, true);
  assert.deepEqual(parsed.decisionReadiness, local.decisionReadiness);
  assert.equal(parsed.hydrationId, local.hydrationId);
  writeFileSync(join(input.checkout, domains[0] + '.md'), 'changed');
  assert.equal(run().status, 1);
});

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  convergeReviews,
  routeEscalation,
  routeWork,
  scheduleParallel,
  verifyCommandChainProjection,
  type EngineRoute,
  type ProjectedAgent,
} from '../bin/multi-model-command-chain.ts';

const routes: EngineRoute[] = [
  { engine: 'opencode', launcher: 'bin/opencode-deepseek.sh', healthy: true, authorized: true, paidApiFallback: false },
  { engine: 'codex', launcher: 'bin/with-subscription-cli.sh codex', healthy: true, authorized: true, paidApiFallback: false },
  { engine: 'claude', launcher: 'api.anthropic.com', healthy: true, authorized: true, paidApiFallback: true },
];

describe('OpenCode-first routing and frontier convergence', () => {
  it('requires the approved OpenCode rail, an independent verifier, and never selects paid fallback', () => {
    const result = routeWork({ id: 'tests', decisionClass: 'routine', bounded: true, independentlyVerifiable: true }, routes);
    assert.equal(result.status, 'READY');
    assert.equal(result.primary?.engine, 'opencode');
    assert.equal(result.verification?.engine, 'codex');
    assert.equal(result.primary?.paidApiFallback, false);
    assert.equal(routeWork({ id: 'tests', decisionClass: 'routine', bounded: true, independentlyVerifiable: true }, [routes[2]]).status, 'UNVERIFIED');
  });

  it('requires independent Gemini/Codex/Claude packets and resolves disagreement deterministically', () => {
    const packets = [
      { reviewer: 'gemini' as const, decisionId: 'auth-1', recommendation: 'A', evidence: [{ ref: 'spec', digest: 'sha256:1' }], confidence: 0.8, independentlyProduced: true },
      { reviewer: 'codex' as const, decisionId: 'auth-1', recommendation: 'B', evidence: [{ ref: 'test', digest: 'sha256:2' }], confidence: 0.9, independentlyProduced: true },
      { reviewer: 'claude' as const, decisionId: 'auth-1', recommendation: 'B', evidence: [{ ref: 'source', digest: 'sha256:3' }], confidence: 0.7, independentlyProduced: true },
    ];
    const result = convergeReviews(packets, 'architect');
    assert.equal(result.status, 'RESOLVED');
    assert.equal(result.recommendation, 'B');
    assert.match(result.rationale, /architect resolves deterministically/);
    assert.equal(convergeReviews(packets.slice(0, 2), 'architect').status, 'UNVERIFIED');
  });
});

describe('AI-only escalation and collision-safe scheduling', () => {
  it('routes every non-CEO through the hierarchy and permits only evidenced CEO escalation to Brian', () => {
    assert.deepEqual(routeEscalation({ from: 'worker', reason: 'external-authority', evidence: ['vendor credential required'] }), { target: 'specialist', contactBrian: false, disposition: 'resolve-ai' });
    assert.deepEqual(routeEscalation({ from: 'architect', reason: 'irreversible', evidence: ['destructive migration'] }), { target: 'ceo', contactBrian: false, disposition: 'resolve-ai' });
    assert.deepEqual(routeEscalation({ from: 'ceo', reason: 'external-authority', evidence: ['new vendor account'] }), { target: 'brian', contactBrian: true, disposition: 'escalate' });
    assert.equal(routeEscalation({ from: 'ceo', reason: 'external-authority', evidence: [] }).contactBrian, false);
  });

  it('builds dependency waves, serializes overlapping file ownership, honors cancellation, and enforces one integrator', () => {
    const units = [
      { id: 'a', dependencies: [], editRoots: ['bin/a'], worktree: '/tmp/a', budgetCents: 10, deadline: '2026-12-01T00:00:00Z', integrationAuthority: 'architect' },
      { id: 'b', dependencies: [], editRoots: ['bin'], worktree: '/tmp/b', budgetCents: 10, deadline: '2026-12-01T00:00:00Z', integrationAuthority: 'architect' },
      { id: 'c', dependencies: ['a'], editRoots: ['tests/c'], worktree: '/tmp/c', budgetCents: 10, deadline: '2026-12-01T00:00:00Z', integrationAuthority: 'architect' },
      { id: 'cancelled', dependencies: [], editRoots: ['docs'], worktree: '/tmp/d', budgetCents: 0, deadline: '2026-12-01T00:00:00Z', integrationAuthority: 'architect' },
    ];
    const schedule = scheduleParallel(units, new Set(['cancelled']));
    assert.deepEqual(schedule.waves, [['a'], ['b', 'c']]);
    assert.deepEqual(schedule.serialized, [['a', 'b']]);
    assert.deepEqual(schedule.rejected, []);
  });
});

describe('command-chain projection', () => {
  it('projects every engine across Paperclip, OpenClaw, Router, profiles, and harnesses with explicit health', () => {
    const manifestPath = path.resolve(import.meta.dirname, '../control-plane/command-chain-projection.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as { agents: Array<{ id: string; engine: ProjectedAgent['engine']; surfaces: ProjectedAgent['surfaces']; launcher: string; startupStatus: string; statusReason: string }> };
    const projected: ProjectedAgent[] = manifest.agents.map((agent) => ({
      ...agent,
      route: { engine: agent.engine, launcher: agent.launcher, healthy: agent.engine !== 'gemini', authorized: true, paidApiFallback: false },
    }));
    const result = verifyCommandChainProjection(projected);
    assert.equal(result.status, 'UNVERIFIED');
    assert.equal(result.agents.find((agent) => agent.id === 'gemini-reviewer')?.status, 'UNVERIFIED');
    assert.ok(result.agents.filter((agent) => agent.status === 'PASS').length === 3);
    assert.deepEqual(new Set(manifest.agents.map((agent) => agent.engine)), new Set(['opencode', 'gemini', 'codex', 'claude']));
    assert.ok(manifest.agents.every((agent) => agent.startupStatus === 'UNVERIFIED' && agent.statusReason.length > 0));
  });
});

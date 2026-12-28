import test from 'node:test'; import assert from 'node:assert/strict';
import { JitSecretBroker, ToolAuthorityBroker, canonicalArgumentHash, promoteTrust, trustAuthorizes, type ToolCall, type ToolProfile } from '../bin/tool-authority-broker.ts';

const call = (overrides: Partial<ToolCall> = {}): ToolCall => ({ runId: 'r1', actorId: 'a1', companyId: 'c1', projectId: 'p1', toolId: 'github.issue.write', schemaHash: 'schema:v1', risk: 'low', arguments: { repository: 'megabyte', action: 'label' }, at: '2026-11-23T12:00:00Z', ...overrides });
const profile: ToolProfile = { gatewayId: 'paperclip', tools: [{ toolId: 'github.issue.write', schemaHash: 'schema:v1', policies: [{ id: 'allow-label', effect: 'allow', toolId: 'github.issue.write', actors: ['a1'], projects: ['p1'], risks: ['low'], argumentConditions: { action: 'label' }, rateLimit: { calls: 1, windowMs: 60_000 } }] }] };

test('profile synchronization is default deny and enforces arguments and rate limit', () => {
  const broker = new ToolAuthorityBroker();
  assert.equal(broker.evaluate(call()).decision, 'deny'); broker.syncProfile(profile);
  assert.equal(broker.evaluate(call()).decision, 'allow');
  assert.equal(broker.evaluate(call()).decision, 'rate-limited');
  assert.equal(broker.evaluate(call({ arguments: { repository: 'megabyte', action: 'delete' } })).decision, 'deny');
});
test('protected tool risks require an exact unexpired authority receipt even when policy allows', () => {
  const broker = new ToolAuthorityBroker();
  broker.syncProfile({ gatewayId: 'paperclip', tools: [{ toolId: 'github.issue.write', schemaHash: 'schema:v1', policies: [{ id: 'allow-destructive', effect: 'allow', toolId: 'github.issue.write', actors: ['a1'], projects: ['p1'], risks: ['destructive-operation'], argumentConditions: { action: 'delete' } }] }] });
  const protectedCall = call({ risk: 'destructive-operation', arguments: { repository: 'megabyte', action: 'delete' } });
  assert.equal(broker.evaluate(protectedCall).reason, 'protected-risk-authority-required');
  assert.equal(broker.evaluate({ ...protectedCall, authorityReceipt: { id: 'authority-1', runId: 'other-run', actorId: 'a1', risks: ['destructive-operation'], expiresAt: '2026-11-23T13:00:00Z', evidence: 'owner approval' } }).reason, 'protected-risk-authority-required');
  assert.equal(broker.evaluate({ ...protectedCall, authorityReceipt: { id: 'authority-1', runId: 'r1', actorId: 'a1', risks: ['destructive-operation'], expiresAt: '2026-11-23T13:00:00Z', evidence: 'owner approval' } }).decision, 'allow');
});
test('simulation is deterministic, reports changes, and consumes no rate limit', () => {
  const broker = new ToolAuthorityBroker();
  const changed = broker.simulate(profile, [call({ arguments: { action: 'label', repository: 'megabyte' } }), call()]);
  assert.equal(changed.length, 2); assert.deepEqual(changed, [...changed].sort((a, b) => a.callHash.localeCompare(b.callHash)));
  broker.syncProfile(profile); assert.equal(broker.evaluate(call()).decision, 'allow');
  assert.equal(canonicalArgumentHash({ b: 2, a: 1 }), canonicalArgumentHash({ a: 1, b: 2 }));
});
test('secrets are run-bound, JIT, trust-gated, expiring, and audited without values', () => {
  const secrets = new JitSecretBroker(); secrets.register('github/token', 'never-log-this'); secrets.grant({ alias: 'github/token', runId: 'r1', actorId: 'a1', minimumTrust: 3, expiresAt: '2026-11-23T13:00:00Z' });
  assert.equal(secrets.read({ alias: 'github/token', runId: 'r1', actorId: 'a1', trust: 2, at: '2026-11-23T12:00:00Z' }), undefined);
  assert.equal(secrets.read({ alias: 'github/token', runId: 'r1', actorId: 'a1', trust: 3, at: '2026-11-23T12:00:00Z' }), 'never-log-this');
  assert.equal(secrets.read({ alias: 'github/token', runId: 'r1', actorId: 'a1', trust: 3, at: '2026-11-23T14:00:00Z' }), undefined);
  assert.equal(JSON.stringify(secrets.audit).includes('never-log-this'), false);
});
test('earned trust is exact, expiring, and revoked by drift or health regression', () => {
  const envelope = promoteTrust(call(), { verifiedCalls: 5, regressions: 0, minimumVerifiedCalls: 5 }, '2026-11-24T00:00:00Z'); assert.ok(envelope);
  assert.equal(trustAuthorizes(envelope!, call(), { anomaly: false, sloBurn: false, regression: false }), true);
  assert.equal(trustAuthorizes(envelope!, call({ schemaHash: 'schema:v2' }), { anomaly: false, sloBurn: false, regression: false }), false);
  assert.equal(trustAuthorizes(envelope!, call(), { anomaly: true, sloBurn: false, regression: false }), false);
  assert.equal(promoteTrust(call(), { verifiedCalls: 4, regressions: 0, minimumVerifiedCalls: 5 }, '2026-11-24T00:00:00Z'), undefined);
});

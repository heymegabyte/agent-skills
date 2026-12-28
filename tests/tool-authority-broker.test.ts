import assert from 'node:assert/strict';
import test from 'node:test';
import { JitSecretBroker, ToolAuthorityBroker, promoteTrust, trustAuthorizes,
  type ToolCall, type ToolProfile } from '../bin/tool-authority-broker.ts';

const at = '2026-11-22T09:00:00Z';
const expiresAt = '2026-11-22T10:00:00Z';
const call: ToolCall = { actorId: 'agent', companyId: 'one', projectId: 'p', runId: 'run',
  toolId: 'report', schemaHash: 'schema', risk: 'read', arguments: { scope: 'project' }, at };
function profile(): ToolProfile {
  return { gatewayId: 'gateway', tools: [{ toolId: 'report', schemaHash: 'schema', policies: [
    { id: 'read', effect: 'allow', toolId: 'report', actors: ['agent'], argumentConditions: { scope: 'project' },
      rateLimit: { calls: 1, windowMs: 1000 } },
  ] }] };
}

test('policy errors and invalid clocks do not grant access or mutate live budgets', () => {
  const broker = new ToolAuthorityBroker();
  assert.equal(broker.evaluate(call).decision, 'deny');
  broker.syncProfile(profile());
  for (const patch of [{ actors: 'agent' }, { rateLimit: { calls: 0, windowMs: 0 } },
    { rateLimit: { calls: NaN, windowMs: 1 } }, { toolId: 'wrong' }, { risks: [''] }]) {
    const invalid = profile();
    Object.assign(invalid.tools[0].policies[0], patch);
    assert.throws(() => broker.syncProfile(invalid));
    assert.throws(() => broker.simulate(invalid, [call]));
  }
  for (const patch of [{ at: 'bad' }, { actorId: '' }, { arguments: Object.create({ scope: 'project' }) },
    { arguments: { scope: 'project', other: NaN } }, { arguments: { scope: 'project', other: Array(2) } }]) {
    assert.equal(broker.evaluate({ ...call, ...patch }).decision, 'deny');
  }
  const deny = profile();
  deny.tools[0].policies[0].effect = 'deny';
  assert.equal(broker.simulate(deny, [call])[0].after, 'deny');
  assert.equal(broker.evaluate(call).decision, 'allow');
  assert.equal(broker.evaluate(call).decision, 'rate-limited');
  assert.equal(broker.evaluate({ ...call, at: '2026-11-22T09:00:01Z' }).decision, 'allow');
});

test('protected decisions require an identified, live and explicitly scoped receipt', () => {
  const broker = new ToolAuthorityBroker();
  broker.syncProfile(profile());
  const receipt = { id: 'approval', actorId: 'agent', runId: 'run', risks: ['payments'], expiresAt, evidence: 'owner' };
  for (const patch of [{ id: '' }, { risks: 'payments' }, { evidence: ' ' }, { expiresAt: at }, { actorId: 'other' }]) {
    assert.equal(broker.evaluate({ ...call, risk: 'payments', authorityReceipt: Object.assign({}, receipt, patch) }).decision, 'deny');
  }
  assert.equal(broker.evaluate({ ...call, risk: 'payments', authorityReceipt: receipt }).decision, 'allow');
});

test('invalid trust and time cannot disclose a secret or create an approval', () => {
  const broker = new JitSecretBroker();
  broker.register('sample', 'fixture-only');
  const grant = { alias: 'sample', actorId: 'agent', runId: 'run', minimumTrust: 0.8, expiresAt };
  assert.throws(() => broker.grant({ ...grant, expiresAt: 'not-time' }));
  broker.grant(grant);
  const read = { ...grant, trust: 1, at };
  for (const patch of [{ trust: NaN }, { trust: Infinity }, { at: 'bad' }, { at: expiresAt }, { actorId: 'other' }]) {
    assert.equal(broker.read({ ...read, ...patch }), undefined);
  }
  assert.equal(broker.read(read), 'fixture-only');
  assert.ok(!JSON.stringify(broker.audit).includes('fixture-only'));
  const evidence = { verifiedCalls: 3, minimumVerifiedCalls: 3, regressions: 0 };
  for (const patch of [{ verifiedCalls: NaN }, { minimumVerifiedCalls: 0 }, { regressions: -1 }]) {
    assert.equal(promoteTrust(call, { ...evidence, ...patch }, expiresAt), undefined);
  }
  const envelope = promoteTrust(call, evidence, expiresAt)!;
  const health = { anomaly: false, sloBurn: false, regression: false };
  assert.equal(trustAuthorizes(envelope, call, health), true);
  for (const patch of [{ companyId: 'two' }, { projectId: 'other' }, { runId: 'other' }, { at: expiresAt }, { at: 'invalid' }]) {
    assert.equal(trustAuthorizes(envelope, { ...call, ...patch }, health), false);
  }
  assert.equal(trustAuthorizes(envelope, call, {} as typeof health), false);
});

test('all matching limits apply together and failed evaluations spend no capacity', () => {
  const broker = new ToolAuthorityBroker();
  const rules = profile();
  const policies = rules.tools[0].policies;
  policies.unshift({ ...policies[0], id: 'broad', rateLimit: { calls: 2, windowMs: 5000 } });
  broker.syncProfile(rules);
  assert.equal(broker.evaluate(call).decision, 'allow');
  assert.equal(broker.evaluate(call).decision, 'rate-limited');
  assert.equal(broker.evaluate({ ...call, at: '2026-11-22T09:00:01Z' }).decision, 'allow');
  assert.equal(broker.evaluate({ ...call, at: '2026-11-22T09:00:02Z' }).decision, 'rate-limited');
  policies.push({ ...policies[0], effect: 'deny', id: 'prohibited' });
  broker.syncProfile(rules);
  assert.equal(broker.evaluate(call).reason, 'explicit-deny');
});

test('an invalid argument cannot be promoted to trust', () => {
  const evidence = { verifiedCalls: 1, minimumVerifiedCalls: 1, regressions: 0 };
  assert.equal(promoteTrust({ ...call, arguments: { x: Infinity } }, evidence, expiresAt), undefined);
});

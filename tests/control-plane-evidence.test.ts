import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { describe, it } from 'node:test';
import {
  attestationPayload,
  contentDigest,
  createEvidenceNode,
  negotiateCapabilities,
  replayDigitalTwin,
  selectActivation,
  serializeInvariantSnapshot,
  validateInvariants,
  verifyAttestation,
  verifyEvidenceGraph,
  type InvariantSnapshot,
  type ProvenanceAttestation,
} from '../bin/control-plane-evidence.ts';

describe('sanitized digital twin and capability negotiation', () => {
  it('computes counterfactual policy outcomes with no mutation surface', () => {
    const outcome = replayDigitalTwin({
      authority: { allowed: true },
      budget: { requiredCents: 25, availableCents: 50 },
      routes: [{ id: 'primary', authorized: false, healthy: true }, { id: 'alternate', authorized: true, healthy: true }],
      wake: { requested: true, deduplicated: true },
      autonomy: { reversible: true, confidence: 0.91, threshold: 0.8 },
    });
    assert.deepEqual(outcome.externalMutations, []);
    assert.equal(outcome.mode, 'counterfactual');
    assert.equal(outcome.route, 'alternate');
    assert.equal(outcome.wake, 'suppress');
    assert.equal(outcome.autonomy, 'execute');
    assert.ok(Object.isFrozen(outcome));
  });

  it('keeps missing, unhealthy, and incompatible runtime behavior visibly disabled', () => {
    const result = negotiateCapabilities(
      [
        { id: 'paperclip.api', minimumVersion: '2.0.0', required: true },
        { id: 'openclaw.wake', required: true },
        { id: 'telemetry.otlp', required: false },
      ],
      [
        { id: 'paperclip.api', version: '1.9.0', healthy: true },
        { id: 'openclaw.wake', version: '1.0.0', healthy: false },
      ],
    );
    assert.equal(result.status, 'BLOCKED');
    assert.deepEqual(result.enabled, []);
    assert.deepEqual(result.disabled.map((item) => item.status), ['BLOCKED', 'BLOCKED', 'UNVERIFIED']);
  });
});

describe('content-addressed evidence and provenance', () => {
  it('revokes verified status when linked evidence is missing or tampered', () => {
    const source = { commit: 'abc123', path: 'bin/runtime.ts' };
    const test = { suite: 'runtime', passed: 12 };
    const sourceNode = createEvidenceNode('source', source, [], '2026-11-23T00:00:00.000Z');
    const testNode = createEvidenceNode('test', test, [sourceNode.id], '2026-11-23T00:00:01.000Z');
    const artifacts = new Map<string, unknown>([[sourceNode.id, source], [testNode.id, test]]);
    assert.equal(verifyEvidenceGraph([sourceNode, testNode], artifacts).status, 'PASS');
    artifacts.set(sourceNode.id, { ...source, commit: 'tampered' });
    const tampered = verifyEvidenceGraph([sourceNode, testNode], artifacts);
    assert.equal(tampered.status, 'UNVERIFIED');
    assert.match(tampered.findings[0], /digest mismatch/);
  });

  it('checks signer, source, subject digest and retains last verified activation on failure', () => {
    const { publicKey, privateKey } = generateKeyPairSync('ed25519');
    const subject = { policy: 'ceo-only', version: 2 };
    const source = { repository: 'heymegabyte/agent-skills', commit: 'deadbeef' };
    const unsigned = {
      subject: 'policy-bundle.json', subjectDigest: contentDigest(subject), source: 'git+https://example/policy',
      sourceDigest: contentDigest(source), signer: 'release-bot',
    };
    const attestation: ProvenanceAttestation = { ...unsigned, signature: sign(null, Buffer.from(attestationPayload(unsigned)), privateKey).toString('base64') };
    const trusted = new Map([['release-bot', publicKey.export({ type: 'spki', format: 'pem' }).toString()]]);
    const good = verifyAttestation(attestation, subject, source, trusted);
    assert.equal(good.status, 'PASS');
    assert.equal(selectActivation('policy:v1', 'policy:v2', good), 'policy:v2');
    const bad = verifyAttestation(attestation, { ...subject, version: 3 }, source, trusted);
    assert.equal(bad.status, 'BLOCKED');
    assert.equal(selectActivation('policy:v1', 'policy:v2', bad), 'policy:v1');
  });
});

describe('state machine invariants', () => {
  it('rejects invalid lifecycle, reservation, cancellation, failover, approval, and promotion combinations', () => {
    const states: InvariantSnapshot['state'][] = ['queued', 'running', 'cancelled', 'failed', 'settled', 'promoted'];
    const reservations: InvariantSnapshot['reservation'][] = ['none', 'active', 'released', 'settled'];
    let checked = 0;
    for (const state of states) for (const reservation of reservations) for (const cancelled of [false, true]) {
      const snapshot: InvariantSnapshot = { state, reservation, cancelled, approved: false, evidenceVerified: false };
      const errors = validateInvariants(snapshot);
      if (errors.length) assert.throws(() => serializeInvariantSnapshot(snapshot), /invalid control-plane transition/);
      else assert.doesNotThrow(() => serializeInvariantSnapshot(snapshot));
      checked += 1;
    }
    assert.equal(checked, 48);
    assert.ok(validateInvariants({ state: 'settled', reservation: 'active', cancelled: false, approved: true, evidenceVerified: true }).length);
    assert.ok(validateInvariants({ state: 'running', reservation: 'active', cancelled: true, approved: true, evidenceVerified: true }).length);
    assert.ok(validateInvariants({ state: 'failed', reservation: 'released', cancelled: false, failoverRoute: 'alternate', approved: true, evidenceVerified: true }).length);
    assert.ok(validateInvariants({ state: 'promoted', reservation: 'settled', cancelled: false, approved: false, evidenceVerified: true }).length);
  });
});

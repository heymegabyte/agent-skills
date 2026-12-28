import { createHash, verify as verifySignature } from 'node:crypto';

export type EvidenceKind = 'intent' | 'policy' | 'skill' | 'model' | 'source' | 'test' | 'cost' | 'deployment' | 'evaluation';
export type VerificationStatus = 'PASS' | 'BLOCKED' | 'UNVERIFIED';

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => `${JSON.stringify(key)}:${canonical(item)}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

export function contentDigest(value: unknown): string {
  return `sha256:${createHash('sha256').update(canonical(value)).digest('hex')}`;
}

export interface EvidenceNode {
  id: string;
  kind: EvidenceKind;
  digest: string;
  links: string[];
  observedAt: string;
}

export function createEvidenceNode(kind: EvidenceKind, artifact: unknown, links: string[] = [], observedAt = new Date().toISOString()): EvidenceNode {
  const digest = contentDigest(artifact);
  return { id: `${kind}:${digest}`, kind, digest, links: [...new Set(links)].sort(), observedAt };
}

export function verifyEvidenceGraph(nodes: EvidenceNode[], artifacts: ReadonlyMap<string, unknown>): { status: VerificationStatus; findings: string[] } {
  const findings: string[] = [];
  const ids = new Set(nodes.map((node) => node.id));
  for (const node of nodes) {
    const artifact = artifacts.get(node.id);
    if (artifact === undefined) findings.push(`${node.id}: artifact unavailable`);
    else if (contentDigest(artifact) !== node.digest) findings.push(`${node.id}: digest mismatch`);
    for (const link of node.links) if (!ids.has(link)) findings.push(`${node.id}: missing link ${link}`);
  }
  return { status: findings.length === 0 ? 'PASS' : 'UNVERIFIED', findings };
}

export interface CapabilityRequirement { id: string; minimumVersion?: string; required: boolean }
export interface RuntimeCapability { id: string; version: string; healthy: boolean; evidenceDigest?: string }

function versionAtLeast(actual: string, minimum: string): boolean {
  const a = actual.split('.').map(Number);
  const b = minimum.split('.').map(Number);
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    if ((a[index] ?? 0) !== (b[index] ?? 0)) return (a[index] ?? 0) > (b[index] ?? 0);
  }
  return true;
}

export function negotiateCapabilities(requirements: CapabilityRequirement[], discovered: RuntimeCapability[]): {
  status: VerificationStatus;
  enabled: string[];
  disabled: Array<{ id: string; status: 'BLOCKED' | 'UNVERIFIED'; reason: string }>;
} {
  const available = new Map(discovered.map((item) => [item.id, item]));
  const enabled: string[] = [];
  const disabled: Array<{ id: string; status: 'BLOCKED' | 'UNVERIFIED'; reason: string }> = [];
  for (const requirement of requirements) {
    const capability = available.get(requirement.id);
    const incompatible = capability && requirement.minimumVersion && !versionAtLeast(capability.version, requirement.minimumVersion);
    if (!capability) disabled.push({ id: requirement.id, status: requirement.required ? 'BLOCKED' : 'UNVERIFIED', reason: 'not discovered' });
    else if (!capability.healthy) disabled.push({ id: requirement.id, status: requirement.required ? 'BLOCKED' : 'UNVERIFIED', reason: 'unhealthy' });
    else if (incompatible) disabled.push({ id: requirement.id, status: requirement.required ? 'BLOCKED' : 'UNVERIFIED', reason: `requires >=${requirement.minimumVersion}, found ${capability.version}` });
    else enabled.push(requirement.id);
  }
  return { status: disabled.some((item) => item.status === 'BLOCKED') ? 'BLOCKED' : disabled.length ? 'UNVERIFIED' : 'PASS', enabled, disabled };
}

export interface ReplayInput {
  authority: { allowed: boolean };
  budget: { requiredCents: number; availableCents: number };
  routes: Array<{ id: string; authorized: boolean; healthy: boolean }>;
  wake: { requested: boolean; deduplicated: boolean };
  autonomy: { reversible: boolean; confidence: number; threshold: number };
}

export interface ReplayOutcome {
  mode: 'counterfactual';
  externalMutations: readonly [];
  authority: 'allow' | 'deny';
  budget: 'reserve' | 'reject';
  route?: string;
  wake: 'dispatch' | 'suppress' | 'none';
  autonomy: 'execute' | 'escalate';
}

export function replayDigitalTwin(input: ReplayInput): ReplayOutcome {
  return Object.freeze({
    mode: 'counterfactual' as const,
    externalMutations: Object.freeze([]) as readonly [],
    authority: input.authority.allowed ? 'allow' : 'deny',
    budget: input.budget.availableCents >= input.budget.requiredCents ? 'reserve' : 'reject',
    route: input.routes.find((route) => route.authorized && route.healthy)?.id,
    wake: !input.wake.requested ? 'none' : input.wake.deduplicated ? 'suppress' : 'dispatch',
    autonomy: input.autonomy.reversible && input.autonomy.confidence >= input.autonomy.threshold ? 'execute' : 'escalate',
  });
}

export type LifecycleState = 'queued' | 'running' | 'cancelled' | 'failed' | 'settled' | 'promoted';
export interface InvariantSnapshot {
  state: LifecycleState;
  reservation: 'none' | 'active' | 'released' | 'settled';
  cancelled: boolean;
  failoverRoute?: string;
  approved: boolean;
  evidenceVerified: boolean;
}

export function validateInvariants(snapshot: InvariantSnapshot): string[] {
  const errors: string[] = [];
  if (snapshot.state === 'settled' && snapshot.reservation === 'active') errors.push('settled execution retains active reservation');
  if (snapshot.cancelled && snapshot.state === 'running') errors.push('cancelled execution remains running');
  if (snapshot.failoverRoute && snapshot.state !== 'running') errors.push('failover route requires running state');
  if (snapshot.state === 'promoted' && !snapshot.approved) errors.push('promotion requires approval');
  if (snapshot.state === 'promoted' && !snapshot.evidenceVerified) errors.push('promotion requires verified evidence');
  return errors;
}

export function serializeInvariantSnapshot(snapshot: InvariantSnapshot): string {
  const errors = validateInvariants(snapshot);
  if (errors.length) throw new Error(`invalid control-plane transition: ${errors.join('; ')}`);
  return canonical(snapshot);
}

export interface ProvenanceAttestation {
  subject: string;
  subjectDigest: string;
  source: string;
  sourceDigest: string;
  signer: string;
  signature: string;
}

export function attestationPayload(attestation: Omit<ProvenanceAttestation, 'signature'>): string {
  return canonical(attestation);
}

export function verifyAttestation(attestation: ProvenanceAttestation, subject: unknown, source: unknown, trustedSigners: ReadonlyMap<string, string>): { status: VerificationStatus; reason: string } {
  if (contentDigest(subject) !== attestation.subjectDigest) return { status: 'BLOCKED', reason: 'subject digest mismatch' };
  if (contentDigest(source) !== attestation.sourceDigest) return { status: 'BLOCKED', reason: 'source digest mismatch' };
  const publicKey = trustedSigners.get(attestation.signer);
  if (!publicKey) return { status: 'BLOCKED', reason: 'untrusted signer' };
  const { signature: _signature, ...unsigned } = attestation;
  const valid = verifySignature(null, Buffer.from(attestationPayload(unsigned)), publicKey, Buffer.from(attestation.signature, 'base64'));
  return valid ? { status: 'PASS', reason: 'trusted source and digest verified' } : { status: 'BLOCKED', reason: 'signature invalid' };
}

export function selectActivation(currentVerifiedRef: string, candidateRef: string, verification: { status: VerificationStatus }): string {
  return verification.status === 'PASS' ? candidateRef : currentVerifiedRef;
}

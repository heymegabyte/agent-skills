import { isRecordedInstant } from './validate-schema-instance.ts';
import { createHash, timingSafeEqual } from 'node:crypto';

export type ToolDecision = 'allow' | 'deny' | 'rate-limited';
export interface ToolAuthorityReceipt { id: string; runId: string; actorId: string; risks: string[]; expiresAt: string; evidence: string }
export interface ToolCall { runId: string; actorId: string; companyId: string; projectId?: string; issueId?: string; toolId: string; schemaHash: string; risk: string; arguments: unknown; at: string; authorityReceipt?: ToolAuthorityReceipt }
export interface ToolPolicy { id: string; effect: 'allow' | 'deny'; toolId: string; actors?: string[]; projects?: string[]; risks?: string[]; argumentConditions?: Record<string, string | number | boolean>; rateLimit?: { calls: number; windowMs: number } }
export interface ToolProfile { gatewayId: string; tools: Array<{ toolId: string; schemaHash: string; policies: ToolPolicy[] }> }
export interface ToolDecisionRecord { decision: ToolDecision; reason: string; policyIds: string[]; argumentHash: string }

const text = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0 && !value.includes('\0');
const instant = (value: unknown): value is string => text(value) && isRecordedInstant(value);
const positive = (value: number) => Number.isSafeInteger(value) && value > 0;
const labels = (value: unknown): value is string[] => Array.isArray(value) && Array.from(value).every(text);
const plain = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && [Object.prototype, null].includes(Object.getPrototypeOf(value));

function validCall(call: ToolCall): boolean {
  return [call.runId, call.actorId, call.companyId, call.toolId, call.schemaHash, call.risk].every(text) &&
    [call.projectId, call.issueId].every(value => value === undefined || text(value)) && instant(call.at);
}

function canonical(value: unknown, parents = new Set<object>()): string {
  if (value === null || typeof value === 'boolean' || typeof value === 'string' || Number.isFinite(value)) return JSON.stringify(value);
  if (!value || typeof value !== 'object' || parents.has(value)) throw new TypeError('Expected JSON arguments');
  parents.add(value);
  try {
    if (Array.isArray(value)) return '[' + Array.from(value, item => canonical(item, parents)).join(',') + ']';
    if (!plain(value)) throw new TypeError('Expected plain JSON object');
    return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonical(value[key], parents)).join(',') + '}';
  } finally { parents.delete(value); }
}
export function canonicalArgumentHash(value: unknown): string { return `sha256:${createHash('sha256').update(canonical(value)).digest('hex')}`; }
function conditionMatches(args: unknown, conditions: ToolPolicy['argumentConditions']): boolean {
  if (!conditions) return true;
  if (!args || typeof args !== 'object') return false;
  return Object.entries(conditions).every(([key, expected]) => Object.hasOwn(args, key) && (args as Record<string, unknown>)[key] === expected);
}

export class ToolAuthorityBroker {
  private profile?: ToolProfile;
  private calls = new Map<string, number[]>();
  syncProfile(profile: ToolProfile): void {
    if (!text(profile.gatewayId) || !Array.isArray(profile.tools)) throw new Error('invalid gateway');
    const ids = new Set<string>();
    const tools = new Set<string>();
    for (const tool of profile.tools) {
      if (!text(tool.toolId) || !text(tool.schemaHash) || tools.has(tool.toolId) || !Array.isArray(tool.policies)) {
        throw new Error('invalid or duplicate tool');
      }
      tools.add(tool.toolId);
      for (const policy of tool.policies) {
        if (ids.has(policy.id)) throw new Error('duplicate policy id');
        const conditions = policy.argumentConditions;
        const limit = policy.rateLimit;
        if (!text(policy.id) || policy.toolId !== tool.toolId || !['allow', 'deny'].includes(policy.effect) ||
            [policy.actors, policy.projects, policy.risks].some(list => list !== undefined && !labels(list)) ||
            (conditions !== undefined && (!plain(conditions) || !Object.values(conditions).every(value =>
              typeof value === 'boolean' || typeof value === 'string' || Number.isFinite(value)))) ||
            (limit !== undefined && (!limit || !positive(limit.calls) || !positive(limit.windowMs)))) {
          throw new Error('invalid tool policy');
        }
        ids.add(policy.id);
      }
    }
    this.profile = structuredClone(profile);
  }
  evaluate(call: ToolCall, options: { sideEffects?: boolean } = {}): ToolDecisionRecord {
    let argumentHash: string;
    try { argumentHash = canonicalArgumentHash(call.arguments); }
    catch { return { decision: 'deny', reason: 'invalid-arguments', policyIds: [], argumentHash: '' }; }
    if (!validCall(call)) return { decision: 'deny', reason: 'invalid-call', policyIds: [], argumentHash };
    if (['auth-security', 'payments', 'destructive-operation', 'external-authority'].includes(call.risk)) {
      const receipt = call.authorityReceipt;
      const authorized = receipt && text(receipt.id) && labels(receipt.risks) && instant(receipt.expiresAt) &&
        receipt.runId === call.runId && receipt.actorId === call.actorId && receipt.risks.includes(call.risk) && text(receipt.evidence) && Date.parse(call.at) < Date.parse(receipt.expiresAt);
      if (!authorized) return { decision: 'deny', reason: 'protected-risk-authority-required', policyIds: [], argumentHash };
    }
    const tool = this.profile?.tools.find(t => t.toolId === call.toolId);
    if (!tool || tool.schemaHash !== call.schemaHash) return { decision: 'deny', reason: tool ? 'schema-drift' : 'default-deny', policyIds: [], argumentHash };
    const matches = tool.policies.filter(p => p.toolId === call.toolId && (!p.actors || p.actors.includes(call.actorId)) && (!p.projects || (!!call.projectId && p.projects.includes(call.projectId))) && (!p.risks || p.risks.includes(call.risk)) && conditionMatches(call.arguments, p.argumentConditions));
    const deny = matches.find(p => p.effect === 'deny');
    if (deny) return { decision: 'deny', reason: 'explicit-deny', policyIds: [deny.id], argumentHash };
    const allowed = matches.filter(policy => policy.effect === 'allow');
    if (!allowed.length) return { decision: 'deny', reason: 'default-deny', policyIds: [], argumentHash };
    const now = Date.parse(call.at);
    const updates = new Map<string, number[]>();
    for (const policy of allowed) {
      const limit = policy.rateLimit;
      if (!limit) continue;
      const key = JSON.stringify([this.profile?.gatewayId, policy.id, call.actorId]);
      const recent = (this.calls.get(key) ?? []).filter(time => time > now - limit.windowMs);
      if (recent.length >= limit.calls) return { decision: 'rate-limited', reason: 'rate-limit', policyIds: [policy.id], argumentHash };
      updates.set(key, [...recent, now]);
    }
    if (options.sideEffects !== false) for (const [key, times] of updates) this.calls.set(key, times);
    return { decision: 'allow', reason: 'scoped-policy', policyIds: allowed.map(policy => policy.id), argumentHash };
  }
  simulate(candidate: ToolProfile, calls: ToolCall[]): Array<{ callHash: string; before: ToolDecision; after: ToolDecision }> {
    const preview = new ToolAuthorityBroker();
    preview.syncProfile(candidate);
    preview.calls = new Map(this.calls);
    return calls.map(call => {
      const before = this.evaluate(call, { sideEffects: false }).decision;
      const after = preview.evaluate(call, { sideEffects: false }).decision;
      return { callHash: canonicalArgumentHash(call), before, after };
    }).filter(result => result.before !== result.after).sort((a, b) => a.callHash.localeCompare(b.callHash));
  }
}

export interface SecretGrant { alias: string; runId: string; actorId: string; minimumTrust: number; expiresAt: string }
export class JitSecretBroker {
  private grants = new Map<string, SecretGrant>(); private values = new Map<string, string>();
  readonly audit: Array<{ alias: string; runId: string; allowed: boolean; reason: string; at: string }> = [];
  register(alias: string, value: string): void { this.values.set(alias, value); }
  grant(grant: SecretGrant): void {
    if (![grant.alias, grant.runId, grant.actorId].every(text) || !instant(grant.expiresAt) ||
        !Number.isFinite(grant.minimumTrust) || grant.minimumTrust < 0) throw new Error('invalid secret grant');
    this.grants.set(`${grant.runId}\0${grant.alias}`, structuredClone(grant)); }
  read(input: { alias: string; runId: string; actorId: string; trust: number; at: string }): string | undefined {
    const grant = this.grants.get(`${input.runId}\0${input.alias}`); let reason = 'granted';
    if (![input.alias, input.runId, input.actorId].every(text) || !instant(input.at) || !Number.isFinite(input.trust)) reason = 'invalid-request';
    else if (!grant) reason = 'no-grant'; else if (grant.actorId !== input.actorId) reason = 'actor-mismatch'; else if (Date.parse(input.at) >= Date.parse(grant.expiresAt)) reason = 'expired'; else if (input.trust < grant.minimumTrust) reason = 'insufficient-trust'; else if (!this.values.has(input.alias)) reason = 'unknown-alias';
    const allowed = reason === 'granted'; this.audit.push({ alias: input.alias, runId: input.runId, allowed, reason, at: input.at });
    return allowed ? this.values.get(input.alias) : undefined;
  }
}

export interface TrustEnvelope { companyId: string; projectId?: string; issueId?: string; runId: string; actorId: string; toolId: string; schemaHash: string; argumentHash: string; risk: string; expiresAt: string }
export function promoteTrust(call: ToolCall, evidence: { verifiedCalls: number; regressions: number; minimumVerifiedCalls: number }, expiresAt: string): TrustEnvelope | undefined {
  if (!validCall(call) || !instant(expiresAt) || !positive(evidence.minimumVerifiedCalls) ||
      !positive(evidence.verifiedCalls) || evidence.regressions !== 0 || evidence.verifiedCalls < evidence.minimumVerifiedCalls || Date.parse(expiresAt) <= Date.parse(call.at)) return undefined;
  let argumentHash: string;
  try { argumentHash = canonicalArgumentHash(call.arguments); } catch { return undefined; }
  return { companyId: call.companyId, projectId: call.projectId, issueId: call.issueId, runId: call.runId,
    actorId: call.actorId, toolId: call.toolId, schemaHash: call.schemaHash, argumentHash, risk: call.risk, expiresAt };
}
export function trustAuthorizes(envelope: TrustEnvelope, call: ToolCall, health: { anomaly: boolean; sloBurn: boolean; regression: boolean }): boolean {
  if (!validCall(call) || !instant(envelope.expiresAt) || !text(envelope.argumentHash) ||
      health.anomaly !== false || health.sloBurn !== false || health.regression !== false || Date.parse(call.at) >= Date.parse(envelope.expiresAt)) return false;
  const equal = (a: string, b: string) => { const aa = Buffer.from(a); const bb = Buffer.from(b); return aa.length === bb.length && timingSafeEqual(aa, bb); };
  let hash: string;
  try { hash = canonicalArgumentHash(call.arguments); } catch { return false; }
  return envelope.companyId === call.companyId && envelope.projectId === call.projectId &&
    envelope.issueId === call.issueId && envelope.runId === call.runId &&
    envelope.actorId === call.actorId && envelope.toolId === call.toolId && envelope.schemaHash === call.schemaHash && envelope.risk === call.risk && equal(envelope.argumentHash, hash);
}

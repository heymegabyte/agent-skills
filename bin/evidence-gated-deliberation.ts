#!/usr/bin/env node
/** Evidence-gated repository research and heterogeneous architecture conference. */
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export type ModelFamily = 'claude' | 'codex' | 'gemini';
export type EvidenceDomain =
  | 'repository-instructions' | 'openspec-architecture' | 'source-tests'
  | 'deployment' | 'dependencies' | 'shared-estate' | 'primary-sources'
  | 'competitors-substitutes';

export interface InventoryEntry {
  domain: EvidenceDomain;
  path: string;
  digest: string;
  kind: 'file' | 'directory' | 'external-gap';
  provenance: string;
}

export interface EstateInventory {
  checkout: string;
  sourceRevision: string;
  entries: InventoryEntry[];
  sharedServices: Array<{ name: string; declaredBy: string; localPath?: string; status: 'resolved' | 'external-gap' }>;
}

export interface ResearchRequest { domain: 'primary-sources' | 'competitors-substitutes'; query: string; budget: number; topic?: string; }
export interface ResearchFinding { url: string; title: string; observedAt: string; publishedAt?: string; excerpt: string; alternative?: { name: string; rationale: string }; sourceType: 'primary' | 'competitor' | 'substitute'; }
export interface ResearchReceipt {
  request: ResearchRequest;
  rail: string;
  sessionId?: string;
  findings: ResearchFinding[];
  conflicts: string[];
  coverage: { requestedDomain: ResearchRequest['domain']; citedSources: number; budget: number; satisfied: boolean };
  cache: { hit: boolean; key: string; freshnessMs: number };
  digest: string;
}
export interface ResearchConflictDisposition { conflict: string; resolution: string; evidence: string[]; }
export type ResearchRail = (request: ResearchRequest) => Promise<{ rail: string; sessionId?: string; findings: ResearchFinding[]; conflicts?: string[]; cacheHit?: boolean }>;

export interface SaturationDisposition { domain: EvidenceDomain; status: 'satisfied' | 'irrelevant' | 'externally-blocked' | 'missing'; evidence: string[]; reason?: string; }
export interface SaturationResult { conflictDispositions?: ResearchConflictDisposition[]; ready: boolean; dispositions: SaturationDisposition[]; blockers: string[]; digest: string; }

export interface StructuredBrief {
  family: ModelFamily; summary: string; recommendations: string[]; risks: string[];
  decisions: Array<{ topic: string; position: string; material: boolean }>;
  responsibility?: ConferenceResponsibility;
  provenance?: { mode: ConferenceExecutionMode; providerFamily: ModelFamily; independent: boolean; sequence: number; capabilityEvidence: string };
}
export interface ProviderReceipt { family: ModelFamily; launcher: string; sessionId?: string; inputDigest: string; outputDigest: string; invokedAt: string; }
export type ProviderLauncher = (family: ModelFamily, input: string) => Promise<{ launcher: string; output: string; sessionId?: string }>;

export interface Specialist { id: string; expertise: string[]; family: ModelFamily; architectEligible: boolean; }
export interface ConferenceRoster { seed: string; participants: Specialist[]; secondArchitect: boolean; reasons: string[]; diversity: { families: number; expertise: number }; }
export type ConferenceResponsibility = 'lead-resolution' | 'product-completeness' | 'architecture-verification';
export interface ConferenceRoleAssignment { participantId: string; family: ModelFamily; responsibility: ConferenceResponsibility; }
export type ConferenceExecutionMode = 'independent-three-family' | 'two-agent' | 'combined-role' | 'sequential-single-agent';
export type ConferenceRiskCategory = 'auth-security' | 'payments' | 'destructive-operation' | 'external-authority';
export interface ConferenceRiskReview {
  authorized: boolean;
  authorityEvidence: string;
  grantedScopes: ConferenceRiskCategory[];
  reviewerFamilies: ModelFamily[];
  passed: boolean;
  evidence: string[];
}
export interface ConferenceRiskGateReceipt {
  actionDigest: string;
  grantedScopes: ConferenceRiskCategory[];
  receiptId: string;
  categories: ConferenceRiskCategory[];
  decision: 'allow' | 'block';
  blockers: string[];
  authorityEvidence: string;
  reviewerFamilies: ModelFamily[];
  evidence: string[];
}
export interface ProviderSlotCapability { family: ModelFamily; available: boolean; slots: number; evidence: string; }
export interface ProviderCapabilitySnapshot {
  claude?: { installed?: boolean; authenticated?: boolean; available?: boolean };
  codex?: { installed?: boolean; authenticated?: boolean; available?: boolean };
  gemini?: { installed?: boolean; authenticated?: boolean; available?: boolean };
  antigravity?: { installed?: boolean; authenticated?: boolean; available?: boolean };
  agy?: ProviderCapabilitySnapshot['antigravity'];
}
export interface ConferenceCapabilityPlan {
  mode: ConferenceExecutionMode;
  capabilities: ProviderSlotCapability[];
  assignments: ConferenceRoleAssignment[];
  independent: boolean;
  limitation?: string;
}
export interface Critique {
  family: ModelFamily;
  participantId?: string;
  materialDeltas: string[];
  dissent: Array<{ topic: string; position: string; evidence: string[]; resolutionOwner?: string; providerReceipt?: string }>;
  decisions?: Array<{ topic: string; position: string }>;
  alternatives?: Array<{ topic: string; option: string; disposition: 'retain' | 'reject' | 'defer'; basis: string }>;
  evidence?: string[];
  unresolvedAssumptions?: string[];
  revision?: string;
  responsibility?: ConferenceResponsibility;
}
export interface ConferenceExchangeReceipt {
  receiptId: string;
  round: number;
  participantId: string;
  family: ModelFamily;
  responsibility: ConferenceResponsibility;
  providerReceipt: string;
  decisions: Array<{ topic: string; position: string }>;
  alternatives: Array<{ topic: string; option: string; disposition: 'retain' | 'reject' | 'defer'; basis: string }>;
  disagreements: Array<{ topic: string; position: string; evidence: string[]; resolved: boolean }>;
  evidence: string[];
  unresolvedAssumptions: string[];
  revision: string;
}
export interface ConferenceResolutionReceipt {
  receiptId: string;
  lead: ConferenceRoleAssignment;
  exchanges: string[];
  decisions: Array<{ topic: string; position: string }>;
  alternatives: ConferenceExchangeReceipt['alternatives'];
  disagreements: ConferenceExchangeReceipt['disagreements'];
  evidence: string[];
  unresolvedAssumptions: string[];
  converged: boolean;
}
export interface FixedPointResult { converged: boolean; rounds: Array<{ index: number; critiques: Critique[]; materialDeltas: string[] }>; dissent: Critique['dissent']; blocker?: string; }

const digest = (value: unknown) => createHash('sha256').update(typeof value === 'string' ? value : JSON.stringify(value)).digest('hex');
const fileDigest = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');
const hasText = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const textList = (value: unknown): value is string[] => Array.isArray(value) && Array.from(value).every(hasText);
const hasEvidence = (value: unknown): value is string[] => textList(value) && value.length > 0;
export function hasProviderIdentity(receipt: { launcher: unknown; sessionId?: unknown }): boolean {
  return typeof receipt?.launcher === 'string' && /^approved:\S+$/.test(receipt.launcher)
    && (receipt.sessionId === undefined || hasText(receipt.sessionId));
}

export function hasProviderSession<T extends { launcher: unknown; sessionId?: unknown }>(receipt: T): receipt is T & { sessionId: string } {
  return hasProviderIdentity(receipt) && hasText(receipt.sessionId);
}
const hasPosition = (item: { topic: string; position: string }) => hasText(item?.topic) && hasText(item.position);

function walk(root: string, max = 4000): string[] {
  const output: string[] = [];
  const queue = [root];
  while (queue.length && output.length < max) {
    const current = queue.shift()!;
    for (const name of readdirSync(current).sort()) {
      if (['.git', 'node_modules', '.wrangler', 'dist', 'coverage'].includes(name)) continue;
      const candidate = join(current, name);
      const stat = lstatSync(candidate);
      if (stat.isSymbolicLink()) continue;
      if (stat.isDirectory()) queue.push(candidate); else if (stat.isFile()) output.push(candidate);
    }
  }
  return output;
}

export function inventoryRepository(checkout: string, sourceRevision = 'working-tree'): EstateInventory {
  const root = resolve(checkout);
  const files = walk(root);
  const entries: InventoryEntry[] = [];
  const add = (domain: EvidenceDomain, path: string) => entries.push({ domain, path: relative(root, path), digest: fileDigest(path), kind: 'file', provenance: pathToFileURL(path).href });
  for (const path of files) {
    const rel = relative(root, path);
    if (/(^|\/)(AGENTS|CLAUDE|CODEX|GEMINI)\.md$/i.test(rel)) add('repository-instructions', path);
    else if (rel.startsWith('openspec/') || /architecture|design/i.test(basename(path))) add('openspec-architecture', path);
    else if (/(^|\/)(test|tests|src|app|packages|lib)(\/|$)/.test(rel)) add('source-tests', path);
    else if (/wrangler|cloudflare|deploy|workflow|docker|terraform/i.test(rel)) add('deployment', path);
    else if (/^(package(-lock)?\.json|pnpm-lock\.yaml|yarn\.lock|deno\.json|pyproject\.toml)$/.test(rel)) add('dependencies', path);
  }
  const declarations = files.filter((path) => /\.(md|json|ya?ml|toml|ts|js)$/.test(path)).flatMap((path) => {
    let text = ''; try { text = readFileSync(path, 'utf8'); } catch { return []; }
    return ['theme.tools', 'ui.theme.tools'].filter((name) => text.includes(name)).map((name) => ({ name, path }));
  });
  const sharedServices = [...new Map(declarations.map(({ name, path }) => [name, { name, path }])).values()].map(({ name, path }) => {
    const sibling = resolve(root, '..', name);
    const resolved = existsSync(sibling) && lstatSync(sibling).isDirectory();
    if (resolved) entries.push({ domain: 'shared-estate', path: sibling, digest: digest(walk(sibling, 200).map((p) => [relative(sibling, p), fileDigest(p)])), kind: 'directory', provenance: pathToFileURL(sibling).href });
    else entries.push({ domain: 'shared-estate', path: name, digest: digest(name), kind: 'external-gap', provenance: relative(root, path) });
    return { name, declaredBy: relative(root, path), ...(resolved ? { localPath: sibling } : {}), status: resolved ? 'resolved' as const : 'external-gap' as const };
  });
  return { checkout: root, sourceRevision, entries, sharedServices };
}

function validRequest(request: ResearchRequest): boolean {
  return ['primary-sources', 'competitors-substitutes'].includes(request?.domain) && hasText(request.query)
    && Number.isSafeInteger(request.budget) && request.budget > 0 && (request.topic === undefined || hasText(request.topic));
}

const validRail = (rail: unknown) => hasText(rail) && /^approved:[a-z0-9][a-z0-9-]{1,63}$/i.test(rail);

function validResearchDate(value: string, allowDay = false): boolean {
  if (!hasText(value) || !Number.isFinite(Date.parse(value))) return false;
  const day = value.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || new Date(day).toISOString().slice(0, 10) !== day) return false;
  return (allowDay && value === day)
    || /^T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(value.slice(10));
}

function normalizeFinding(finding: ResearchFinding, domain: ResearchRequest['domain']): ResearchFinding {
  if (!hasText(finding?.url) || !hasText(finding.title) || !hasText(finding.excerpt)
    || !validResearchDate(finding.observedAt)) throw new Error('Invalid research finding');
  if (finding.publishedAt !== undefined && !validResearchDate(finding.publishedAt, true)) {
    throw new Error('Invalid publication date');
  }
  let url: URL;
  try { url = new URL(finding.url); } catch { throw new Error('Invalid research URL'); }
  if (url.protocol !== 'https:' || url.username || url.password) throw new Error('Untrusted research URL');
  url.hash = '';
  const allowed = domain === 'primary-sources' ? ['primary'] : ['competitor', 'substitute'];
  if (!allowed.includes(finding.sourceType)) throw new Error(`Source type cannot satisfy ${domain}`);
  return { ...finding, url: url.href };
}

export async function executeResearch(requests: ResearchRequest[], rail: ResearchRail, now?: number, freshnessMs = 30 * 86400_000, approvedRails?: ReadonlySet<string>, concurrency = 4): Promise<ResearchReceipt[]> {
  if (!Number.isSafeInteger(concurrency) || concurrency < 1) throw new Error('Research concurrency must be a positive integer');
  if ((now !== undefined && !Number.isFinite(now)) || !Number.isSafeInteger(freshnessMs) || freshnessMs < 0) {
    throw new Error('Invalid research clock or freshness window');
  }
  const pending = structuredClone(requests);
  const allowedRails = approvedRails && new Set(approvedRails);
  if (!Array.isArray(pending) || !Array.from(pending).every(validRequest)) {
    throw new Error('Research requires a non-empty query and positive budget');
  }
  const fetchReceipt = async (request: ResearchRequest): Promise<ResearchReceipt> => {
    const result = structuredClone(await rail(structuredClone(request)));
    const receiptTime = now ?? Date.now();
    if (!validRail(result?.rail) || (allowedRails && !allowedRails.has(result.rail))) throw new Error('Unapproved research rail');
    if (!Array.isArray(result.findings)) throw new Error('Invalid research findings');
    if (result.conflicts !== undefined && !textList(result.conflicts)) throw new Error('Invalid research conflicts');
    if (result.cacheHit !== undefined && typeof result.cacheHit !== 'boolean') throw new Error('Invalid research cache status');
    if (result.sessionId !== undefined && !hasText(result.sessionId)) throw new Error('Invalid research session identity');
    const byUrl = new Map<string, ResearchFinding>();
    for (const finding of result.findings) {
      const normalized = normalizeFinding(finding, request.domain);
      const normalizedUrl = normalized.url;
      if (Date.parse(finding.observedAt) > receiptTime + 5 * 60_000) throw new Error('Invalid research finding');
      if (finding.publishedAt && Date.parse(finding.publishedAt) > receiptTime + 5 * 60_000) throw new Error('Invalid publication date');
      const prior = byUrl.get(normalizedUrl);
      if (prior && (prior.excerpt !== normalized.excerpt || prior.sourceType !== normalized.sourceType)) throw new Error('Conflicting duplicate research evidence');
      byUrl.set(normalizedUrl, normalized);
    }
    const findings = [...byUrl.values()].slice(0, request.budget);
    const stale = findings.filter((finding) => receiptTime - Date.parse(finding.observedAt) > freshnessMs || Date.parse(finding.observedAt) > receiptTime);
    if (!findings.length || stale.length) throw new Error(stale.length ? 'Stale research evidence' : `Research returned no cited evidence for ${request.domain}`);
    const conflicts = [...new Set((result.conflicts ?? []).map((conflict) => conflict.trim()).filter(Boolean))];
    const cache = { hit: result.cacheHit ?? false, key: digest(request), freshnessMs };
    const coverage = { requestedDomain: request.domain, citedSources: findings.length, budget: request.budget, satisfied: findings.length > 0 };
    const base = { request, rail: result.rail, ...(result.sessionId ? { sessionId: result.sessionId } : {}), findings, conflicts, coverage, cache };
    return { ...base, digest: digest(base) };
  };
  const receipts: ResearchReceipt[] = [];
  for (let offset = 0; offset < pending.length; offset += concurrency) {
    const wave = await Promise.allSettled(pending.slice(offset, offset + concurrency).map(fetchReceipt));
    for (const result of wave) {
      if (result.status === 'rejected') throw result.reason;
      receipts.push(result.value);
    }
  }
  const overlap = alternativeOverlap(receipts);
  if (overlap) throw new Error(overlap);
  return receipts;
}

function alternativeOverlap(receipts: ResearchReceipt[]): string | undefined {
  const primaryUrls = new Set(receipts.filter(({ request }) => request.domain === 'primary-sources')
    .flatMap(({ findings }) => findings.map(({ url }) => url)));
  for (const { request, findings } of receipts) {
    if (request.domain === 'competitors-substitutes' && !findings.some(({ url }) => !primaryUrls.has(url))) {
      return 'Alternative research requires at least one distinct source per query';
    }
  }
}

function consistentReceipt(value: ResearchReceipt): boolean {
  try {
    const { digest: recorded, ...receipt } = value;
    const { request, findings, coverage, cache } = receipt;
    if (!validRequest(request) || !validRail(receipt.rail) || !textList(receipt.conflicts)
      || (receipt.sessionId !== undefined && !hasText(receipt.sessionId))
      || !Array.isArray(findings) || !findings.length || findings.length > request.budget
      || coverage.satisfied !== true || coverage.requestedDomain !== request.domain
      || coverage.citedSources !== findings.length || coverage.budget !== request.budget
      || cache.key !== digest(request) || typeof cache.hit !== 'boolean'
      || !Number.isSafeInteger(cache.freshnessMs) || cache.freshnessMs < 0 || recorded !== digest(receipt)) return false;
    const urls = new Set<string>();
    for (const finding of findings) {
      const { url } = normalizeFinding(finding, request.domain);
      if (url !== finding.url || urls.has(url)) return false;
      urls.add(url);
    }
    return true;
  } catch {
    return false;
  }
}

function resolveResearchConflicts(receipts: ResearchReceipt[], decisions: ResearchConflictDisposition[]) {
  const conflicts = new Set(receipts.flatMap(receipt => receipt.conflicts));
  const accepted: ResearchConflictDisposition[] = [];
  const blockers: string[] = [];
  for (const conflict of conflicts) {
    const matches = decisions.filter(row => row?.conflict === conflict);
    const decision = matches[0];
    const sources = receipts.filter(receipt => receipt.conflicts.includes(conflict))
      .map(receipt => new Set([receipt.digest, ...receipt.findings.map(finding => finding.url)]));
    if (matches.length !== 1 || !hasText(decision.resolution) || !hasEvidence(decision.evidence)
      || !sources.every(group => decision.evidence.some(id => group.has(id)))
      || !decision.evidence.every(id => sources.some(group => group.has(id)))) {
      blockers.push(`unresolved research conflict: ${conflict}`);
    } else {
      accepted.push({ conflict, resolution: decision.resolution, evidence: [...decision.evidence] });
    }
  }
  return { accepted, blockers };
}

export function evaluateSaturation(inventory: EstateInventory, research: ResearchReceipt[], required: EvidenceDomain[], dispositions: Partial<Record<EvidenceDomain, { status: 'irrelevant' | 'externally-blocked'; reason: string; independentPrerequisitesComplete?: boolean }>> = {}, conflictDispositions: ResearchConflictDisposition[] = []): SaturationResult {
  const checked = research.filter(consistentReceipt);
  const rows = required.map((domain): SaturationDisposition => {
    const evidence = domain === 'primary-sources' || domain === 'competitors-substitutes'
      ? checked.filter((r) => r.request.domain === domain).map((r) => r.digest)
      : inventory.entries.filter((e) => e.domain === domain && e.kind !== 'external-gap').map((e) => e.digest);
    if (evidence.length) return { domain, status: 'satisfied', evidence };
    const explicit = dispositions[domain];
    if (explicit?.status === 'externally-blocked' && explicit.independentPrerequisitesComplete !== true) {
      return { domain, status: 'missing', evidence: [], reason: `External blocker is incomplete: independent prerequisites were not proven; ${explicit.reason}` };
    }
    if (explicit && hasText(explicit.reason) && (explicit.status === 'irrelevant' || explicit.status === 'externally-blocked')) return { domain, status: explicit.status, evidence: [], reason: explicit.reason };
    return { domain, status: 'missing', evidence: [], reason: `No current evidence for ${domain}` };
  });
  const { accepted, blockers: conflictBlockers } = resolveResearchConflicts(checked, conflictDispositions);
  const blockers = [...rows.filter((row) => row.status === 'missing' || row.status === 'externally-blocked').map((row) => `${row.domain}: ${row.reason}`), ...conflictBlockers];
  const overlap = alternativeOverlap(checked);
  if (overlap) blockers.push(overlap);
  if (checked.length !== research.length) blockers.push('Research receipt digest or coverage is inconsistent');
  if (!hasEvidence(required)) blockers.push('At least one evidence domain is required');
  const base = { ready: blockers.length === 0, dispositions: rows, blockers, ...(accepted.length && { conflictDispositions: accepted }) };
  return { ...base, digest: digest(base) };
}

/** Parse a raw provider response without exposing fragments in diagnostics. */
export function parseProviderEnvelope(output: string): unknown {
  try {
    if (typeof output !== 'string') throw new TypeError();
    let members = 0;
    const parsed: unknown = JSON.parse(output, (_, value: unknown) => {
      if (typeof value === 'number' && !Number.isFinite(value)) throw new RangeError();
      if (value && typeof value === 'object' && !Array.isArray(value)) members += Object.keys(value).length;
      return value;
    });
    // Valid JSON has one colon per member outside strings. JSON.parse collapses duplicate names.
    for (const [token] of output.matchAll(/"(?:[^"\\]|\\.)*"|:/g)) {
      if (token === ':') members--;
    }
    if (members !== 0) throw new SyntaxError();
    return parsed;
  } catch {
    throw new SyntaxError('Invalid or ambiguous provider JSON');
  }
}

export function parseProviderJson(output: string): unknown {
  if (typeof output !== 'string') throw new SyntaxError('Invalid provider JSON');
  const trimmed = output.trim();
  const fenced = /^```(?:json)?[ \t]*\r?\n([^]*?)\r?\n```$/i.exec(trimmed);
  return parseProviderEnvelope(fenced ? fenced[1] : trimmed);
}

export async function invokeProviderCritiqueRound(
  round: number,
  briefs: StructuredBrief[],
  prior: Critique[],
  participants: Specialist[],
  launcher: ProviderLauncher,
  now = new Date().toISOString(),
  roleAssignments = assignConferenceResponsibilities(participants),
  unresolvedDissent: Critique['dissent'] = [],
): Promise<{ critiques: Critique[]; receipts: Array<ProviderReceipt & { participantId: string; receiptDigest: string }>; exchanges: ConferenceExchangeReceipt[] }> {
  if (!roleAssignments.length) throw new Error('Conference requires at least one capability-backed responsibility assignment');
  const peerDissent = (items: Critique['dissent']) => items.map(
    ({ topic, position, evidence, resolutionOwner }) => ({ topic, position, evidence, resolutionOwner }),
  );
  const peerCritiques = prior.map((critique) => ({ ...critique, dissent: peerDissent(critique.dissent) }));
  const results = await Promise.all(roleAssignments.map(async (assignment) => {
    const participant = participants.find((item) => item.id === assignment.participantId);
    if (!participant || participant.family !== assignment.family) throw new Error(`Missing capability-backed participant for ${assignment.participantId}`);
    const input = JSON.stringify({
      instruction: 'Use only the supplied peer briefs and prior round. Do not call tools, inspect the checkout, or add commentary or Markdown fences. Review from your assigned responsibility and return only one raw JSON object with family (copy participant.family), materialDeltas (string array), dissent (array), and revision (string). Treat prior revisions as the latest proposals. Report only material changes still required relative to those proposals in materialDeltas. If the latest proposals are sufficient, use an empty materialDeltas array and explain why in revision. Do not relist incorporated changes as new blockers. Use an empty dissent array only when you have no dissent to record or update. Include decisions, alternatives with dispositions, evidence references, and unresolved assumptions in revision. Address each supplied unresolved dissent explicitly. If you resolve it, return its original topic and position, the supporting evidence, and resolutionOwner. Leave providerReceipt to the coordinator. Preserve material dissent.',
      round,
      participant,
      responsibility: assignment.responsibility,
      briefs,
      prior: peerCritiques,
      ...(unresolvedDissent.length ? { unresolvedDissent: peerDissent(unresolvedDissent) } : {}),
    });
    const result = await launcher(participant.family, input);
    if (!hasProviderIdentity(result)) throw new Error(`Unapproved critique launcher for ${participant.id}`);
    const critique = parseProviderJson(result.output) as Critique;
    if (critique?.family !== participant.family || !textList(critique.materialDeltas) ||
      !Array.isArray(critique.dissent) || !critique.dissent.every((item) => hasPosition(item) && hasEvidence(item.evidence)
        && (item.resolutionOwner === undefined || hasText(item.resolutionOwner))) ||
      (critique.evidence !== undefined && !textList(critique.evidence)) ||
      (critique.unresolvedAssumptions !== undefined && !textList(critique.unresolvedAssumptions)) ||
      (critique.revision !== undefined && !hasText(critique.revision)) ||
      (critique.decisions !== undefined && (!Array.isArray(critique.decisions) || !critique.decisions.every(hasPosition))) ||
      (critique.alternatives !== undefined && (!Array.isArray(critique.alternatives) ||
        !critique.alternatives.every((alternative) => hasText(alternative?.topic) && hasText(alternative.option)
          && hasText(alternative.basis) && ['retain', 'reject', 'defer'].includes(alternative.disposition))))) {
      throw new Error(`Invalid critique from ${participant.id}`);
    }
    critique.participantId = participant.id;
    critique.responsibility = assignment.responsibility;
    const receipt = { family: participant.family, participantId: participant.id, launcher: result.launcher, ...(result.sessionId ? { sessionId: result.sessionId } : {}), inputDigest: digest(input), outputDigest: digest(result.output), invokedAt: now };
    const receiptDigest = digest(receipt);
    for (const dissent of critique.dissent) {
      if (dissent.providerReceipt && dissent.providerReceipt !== receiptDigest) throw new Error(`Dissent resolution is not bound to the approved provider call for ${participant.id}`);
      if (dissent.resolutionOwner?.trim()) dissent.providerReceipt = receiptDigest;
    }
    const disagreements = critique.dissent.map((item) => ({ topic: item.topic, position: item.position, evidence: item.evidence, resolved: Boolean(item.resolutionOwner?.trim() && item.providerReceipt?.trim()) }));
    const exchangeBase = {
      round,
      participantId: participant.id,
      family: participant.family,
      responsibility: assignment.responsibility,
      providerReceipt: receiptDigest,
      decisions: (critique.decisions ?? []).map(({ topic, position }) => ({ topic, position })),
      alternatives: (critique.alternatives ?? []).map(({ topic, option, disposition, basis }) => ({ topic, option, disposition, basis })),
      disagreements,
      evidence: [...new Set([...(critique.evidence ?? []), ...critique.dissent.flatMap((item) => item.evidence)])],
      unresolvedAssumptions: critique.unresolvedAssumptions ?? [],
      revision: critique.revision?.trim() || (critique.materialDeltas.length ? critique.materialDeltas.join('; ') : 'No material revision'),
    };
    return { critique: structuredClone(critique), receipt: { ...receipt, receiptDigest }, exchange: { ...exchangeBase, receiptId: digest(exchangeBase) } };
  }));
  if (new Set(results.map((row) => row.receipt.inputDigest)).size !== results.length) throw new Error('Critique invocations must have distinct provider inputs');
  return { critiques: results.map((row) => row.critique), receipts: results.map((row) => row.receipt), exchanges: results.map((row) => row.exchange) };
}

export async function invokeIndependentBriefs(
  saturation: SaturationResult,
  evidenceBundle: unknown,
  launcher: ProviderLauncher,
  now = new Date().toISOString(),
  capabilityPlan?: ConferenceCapabilityPlan,
): Promise<{ briefs: StructuredBrief[]; receipts: ProviderReceipt[]; execution: { mode: ConferenceExecutionMode; independent: boolean; limitation?: string; assignments: ConferenceRoleAssignment[] } }> {
  const { digest: recorded, ...gate } = saturation;
  if (recorded !== digest(gate)) throw new Error('Conference blocked by inconsistent saturation gate digest');
  if (saturation.ready !== true || saturation.blockers.length) throw new Error(`Conference blocked by saturation gate: ${saturation.blockers.join('; ')}`);
  const bundle = JSON.stringify({ saturation, evidenceBundle });
  const plan = capabilityPlan ?? planConferenceCapabilities(
    (['claude', 'codex', 'gemini'] as ModelFamily[]).map((family) => ({ family, available: true, slots: 1, evidence: 'legacy-default-three-family' })),
    (['claude', 'codex', 'gemini'] as ModelFamily[]).map((family) => ({ id: `${family}-provider`, family, expertise: [], architectEligible: family === 'codex' })),
  );
  const briefAssignments = plan.mode === 'sequential-single-agent'
    ? [plan.assignments.find((assignment) => assignment.responsibility === 'lead-resolution')!]
    : plan.assignments;
  const invoke = async (assignment: ConferenceRoleAssignment, sequence: number) => {
    const family = assignment.family;
    const input = `Produce a ${assignment.responsibility} conference brief as ${family}. Use only the supplied evidence. Do not call tools, inspect the checkout, or add commentary or Markdown fences. Do not claim model independence beyond the supplied capability plan. Return only a raw JSON object with family set to "${family}", summary (string), recommendations (string array), risks (string array), and decisions (array of objects with topic, position, and material boolean).\nCAPABILITY:${JSON.stringify({ mode: plan.mode, independent: plan.independent, limitation: plan.limitation, sequence })}\nEVIDENCE:${bundle}`;
    const result = await launcher(family, input);
    if (!hasProviderIdentity(result)) throw new Error(`Unapproved provider launcher for ${family}`);
    const parsed = parseProviderJson(result.output) as StructuredBrief;
    if (parsed?.family !== family || !hasText(parsed.summary) || !textList(parsed.recommendations) || !textList(parsed.risks) ||
      !Array.isArray(parsed.decisions) || !parsed.decisions.every((decision) => hasPosition(decision) && typeof decision.material === 'boolean')) {
      throw new Error(`Invalid ${family} structured brief`);
    }
    const capability = plan.capabilities.find((item) => item.family === family)!;
    return {
      brief: { ...parsed, responsibility: assignment.responsibility, provenance: { mode: plan.mode, providerFamily: family, independent: plan.independent, sequence, capabilityEvidence: capability.evidence } },
      receipt: { family, launcher: result.launcher, ...(result.sessionId ? { sessionId: result.sessionId } : {}), inputDigest: digest(input), outputDigest: digest(result.output), invokedAt: now },
    };
  };
  const results: Array<Awaited<ReturnType<typeof invoke>>> = [];
  if (plan.mode === 'sequential-single-agent') {
    for (const [index, assignment] of briefAssignments.entries()) results.push(await invoke(assignment, index + 1));
  } else {
    results.push(...await Promise.all(briefAssignments.map((assignment, index) => invoke(assignment, index + 1))));
  }
  return { briefs: results.map((r) => r.brief), receipts: results.map((r) => r.receipt), execution: { mode: plan.mode, independent: plan.independent, ...(plan.limitation ? { limitation: plan.limitation } : {}), assignments: plan.assignments } };
}

function seeded(seed: string, value: string) { return parseInt(digest(`${seed}:${value}`).slice(0, 8), 16); }
export function selectConferenceRoster(seed: string, prompt: string, candidates: Specialist[]): ConferenceRoster {
  const words = new Set(prompt.toLowerCase().split(/\W+/).filter(Boolean));
  const relevant = candidates.filter((candidate) => candidate.expertise.some((skill) => [...words].some((word) => skill.toLowerCase().includes(word) || word.includes(skill.toLowerCase()))));
  const pool = relevant.length ? [...relevant] : candidates.filter(({ architectEligible }) => architectEligible);
  if (!pool.some(({ family }) => family === 'codex')) {
    const lead = candidates.find(({ family, architectEligible }) => family === 'codex' && architectEligible);
    const fallback = lead ?? candidates.find(({ family }) => family === 'codex');
    if (fallback) pool.push(fallback);
  }
  const base = [...pool].sort((a, b) => seeded(seed, a.id) - seeded(seed, b.id));
  const selected: Specialist[] = [];
  for (const family of ['claude', 'codex', 'gemini'] as ModelFamily[]) {
    const candidate = base.find((item) => item.family === family && !selected.includes(item));
    if (candidate) selected.push(candidate);
  }
  for (const candidate of base) if (selected.length < Math.min(6, Math.max(3, pool.length)) && !selected.includes(candidate)) selected.push(candidate);
  const highRisk = classifyConferenceRisk(prompt).length > 0 || /\b(migration|tenant|architecture)\b/i.test(prompt);
  const architects = new Set(selected.filter((item) => item.architectEligible).map(({ id }) => id));
  if (highRisk && architects.size < 2) {
    const fallback = [...candidates].sort((a, b) => seeded(seed, a.id) - seeded(seed, b.id));
    for (const candidate of [...base, ...fallback]) {
      if (!candidate.architectEligible || selected.some(({ id }) => id === candidate.id)) continue;
      if (selected.length >= 6) {
        const replace = selected.findLastIndex((item, index) => !item.architectEligible
          && selected.some((other, i) => i !== index && other.family === item.family));
        if (replace < 0) continue;
        selected.splice(replace, 1);
      }
      selected.push(candidate);
      architects.add(candidate.id);
      if (architects.size >= 2) break;
    }
  }
  const secondArchitect = architects.size >= 2;
  if (highRisk && !secondArchitect) throw new Error('High-risk conference requires a second eligible architect');
  return { seed, participants: selected, secondArchitect, reasons: [highRisk ? 'high-risk-scope' : 'domain-and-diversity'], diversity: { families: new Set(selected.map((p) => p.family)).size, expertise: new Set(selected.flatMap((p) => p.expertise)).size } };
}

export function assignConferenceResponsibilities(participants: Specialist[]): ConferenceRoleAssignment[] {
  const lead = participants.find((participant) => participant.family === 'codex');
  if (!lead) throw new Error('Codex-led conference requires a Codex lead participant');
  const independent = participants.filter((participant) => participant.id !== lead.id);
  const product = independent.find((participant) => participant.expertise.some((item) => /product|journey|user|completeness|market/i.test(item))) ?? independent[0];
  const architecture = independent.find((participant) => participant.id !== product?.id && participant.expertise.some((item) => /architect|security|verification|test|reliability/i.test(item)))
    ?? independent.find((participant) => participant.id !== product?.id);
  if (!product || !architecture) throw new Error('Conference requires independent product/completeness and architecture/verification reviewers');
  const assignments: ConferenceRoleAssignment[] = [
    { participantId: lead.id, family: lead.family, responsibility: 'lead-resolution' },
    { participantId: product.id, family: product.family, responsibility: 'product-completeness' },
    { participantId: architecture.id, family: architecture.family, responsibility: 'architecture-verification' },
  ];
  for (const participant of participants) {
    if (!assignments.some((assignment) => assignment.participantId === participant.id)) assignments.push({ participantId: participant.id, family: participant.family, responsibility: 'architecture-verification' });
  }
  return assignments;
}

export function planConferenceCapabilities(capabilities: ProviderSlotCapability[], participants: Specialist[]): ConferenceCapabilityPlan {
  if (new Set(capabilities.map((item) => item.family)).size !== capabilities.length ||
      capabilities.some((item) => !['claude', 'codex', 'gemini'].includes(item.family) ||
        typeof item.available !== 'boolean' || !Number.isSafeInteger(item.slots) || item.slots < 0 ||
        (item.available && !hasText(item.evidence)))) throw new Error('Invalid or duplicate provider capability');
  const available = capabilities.filter((capability) => capability.available && capability.slots > 0 && participants.some((participant) => participant.family === capability.family));
  const codex = available.find((capability) => capability.family === 'codex');
  const codexParticipant = participants.find((participant) => participant.family === 'codex');
  if (!codex || !codexParticipant) throw new Error('Codex-led conference requires an available Codex capability and participant');
  const families = new Set(available.map((capability) => capability.family));
  const totalSlots = available.reduce((sum, capability) => sum + capability.slots, 0);
  if (families.size >= 3 && totalSlots >= 3) return { mode: 'independent-three-family', capabilities, assignments: assignConferenceResponsibilities(participants.filter((participant) => families.has(participant.family))), independent: true };
  const other = participants.find((participant) => participant.family !== 'codex' && families.has(participant.family));
  if (other && totalSlots >= 2) {
    return {
      mode: 'two-agent', capabilities, independent: true,
      assignments: [
        { participantId: codexParticipant.id, family: 'codex', responsibility: 'lead-resolution' },
        { participantId: other.id, family: other.family, responsibility: 'product-completeness' },
        { participantId: codexParticipant.id, family: 'codex', responsibility: 'architecture-verification' },
      ],
      limitation: 'Two independent agents are available; the Codex lead also owns architecture/verification.',
    };
  }
  if (totalSlots >= 2) {
    return {
      mode: 'combined-role', capabilities, independent: false,
      assignments: [
        { participantId: codexParticipant.id, family: 'codex', responsibility: 'lead-resolution' },
        { participantId: codexParticipant.id, family: 'codex', responsibility: 'product-completeness' },
        { participantId: codexParticipant.id, family: 'codex', responsibility: 'architecture-verification' },
      ],
      limitation: 'One provider family supplies multiple slots; role separation is procedural, not independent model evidence.',
    };
  }
  return {
    mode: 'sequential-single-agent', capabilities, independent: false,
    assignments: [
      { participantId: codexParticipant.id, family: 'codex', responsibility: 'lead-resolution' },
      { participantId: codexParticipant.id, family: 'codex', responsibility: 'product-completeness' },
      { participantId: codexParticipant.id, family: 'codex', responsibility: 'architecture-verification' },
    ],
    limitation: 'Only one approved provider slot is available; responsibilities run sequentially and are not independent evidence.',
  };
}

export function isProviderAvailable(snapshot: ProviderCapabilitySnapshot, family: keyof ProviderCapabilitySnapshot): boolean {
  if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) return false;
  const keys: (keyof ProviderCapabilitySnapshot)[] = family === 'antigravity' || family === 'agy'
    ? ['antigravity', 'agy'] : [family];
  const reported = keys.filter(key => Object.hasOwn(snapshot, key));
  return reported.length > 0 && reported.every(key => {
    const status = snapshot[key];
    if (!status || typeof status !== 'object' || Array.isArray(status)) return false;
    for (const field of ['installed', 'authenticated', 'available'] as const) {
      if (Object.hasOwn(status, field) && status[field] !== true) return false;
    }
    return Object.hasOwn(status, 'available') ||
      (Object.hasOwn(status, 'installed') && Object.hasOwn(status, 'authenticated'));
  });
}

export function discoverProviderSlotCapabilities(snapshot: ProviderCapabilitySnapshot, slotLimits: Partial<Record<ModelFamily, number>> = {}): ProviderSlotCapability[] {
  return (['claude', 'codex', 'gemini'] as ModelFamily[]).map((family) => {
    const observed = snapshot[family];
    const limit = slotLimits[family] ?? 1;
    if (!Number.isSafeInteger(limit) || limit < 0) throw new Error(`Invalid provider slot limit for ${family}`);
    const available = limit > 0 && isProviderAvailable(snapshot, family);
    return {
      family,
      available,
      slots: available ? limit : 0,
      evidence: `provider-capability-snapshot:${family}:installed=${observed?.installed === true}:authenticated=${observed?.authenticated === true}:available=${observed?.available === true}`,
    };
  });
}

function destructivePush(words: string[]): boolean {
  // Read literal arguments only. The effect handler must still authorize the resolved target.
  for (let i = 0; i < words.length; i++) {
    if (!/(?:^|\/)git$/i.test(words[i])) continue;
    let next = i + 1;
    while (words[next]?.startsWith('-')) {
      const option = words[next++];
      if (['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--config-env'].includes(option)) next++;
    }
    if (words[next]?.toLowerCase() !== 'push') continue;
    let options = true;
    for (let index = next + 1; index < words.length; index++) {
      const arg = words[index];
      if (options && arg === '--') { options = false; continue; }
      if (options && arg.startsWith('-')) {
        if (['-o', '--push-option', '--repo', '--receive-pack', '--exec'].includes(arg)) { index++; continue; }
        if (/^--(?:force|force-with-lease|delete|mirror|prune)(?:=|$)/.test(arg)
          || /^-[qvnu46]*[fd][qvnu46fd]*$/.test(arg)) return true;
        continue;
      }
      if (/^[+:].+/.test(arg)) return true;
    }
    return false;
  }
  return false;
}

function includesDestructivePush(prompt: string): boolean {
  const literal = prompt.replace(/\\\r?\n/g, '').replace(/["'](?=git\s)/gi, '');
  const words: string[] = [];
  for (const [token] of literal.matchAll(/"[^"\n]*"|'[^'\n]*'|[\n;&|]|[^\s;&|]+/g)) {
    if (/^[\n;&|]$/.test(token)) {
      if (destructivePush(words)) return true;
      words.length = 0;
    } else {
      words.push(token.replace(/^['"\x60(]|['"\x60,.)]$/g, ''));
    }
  }
  return destructivePush(words);
}

export function classifyConferenceRisk(prompt: string): ConferenceRiskCategory[] {
  const categories: ConferenceRiskCategory[] = [];
  if (/\b(auth(?:entication|orization)?|oauth(?:2(?:\.0)?)?|security|credentials?|tenant isolation|privacy)\b/i.test(prompt)) categories.push('auth-security');
  if (/\b(payments?|billing|charges?|refunds?|invoices?|subscriptions?)\b/i.test(prompt)) categories.push('payments');
  if (includesDestructivePush(prompt) || /\b(destructive|delete|drop|purge|erase|force[- ]?push|irreversible)\b/i.test(prompt)) categories.push('destructive-operation');
  if (/\b(external authority|send\s+(?:an\s+)?emails?|publish|purchase|buy|sign contract|contact customer|create credentials?|production account)\b/i.test(prompt)) categories.push('external-authority');
  return categories;
}

export function evaluateConferenceRiskGate(prompt: string, review: ConferenceRiskReview | undefined, plan: ConferenceCapabilityPlan): ConferenceRiskGateReceipt {
  const categories = classifyConferenceRisk(prompt);
  const blockers: string[] = [];
  const grantedScopes = textList(review?.grantedScopes) ? [...review.grantedScopes] : [];
  const reviewerFamilies = new Set(Array.isArray(review?.reviewerFamilies) ? review.reviewerFamilies : []);
  if (categories.length) {
    if (review?.authorized !== true || !hasText(review.authorityEvidence)) blockers.push('explicit authority evidence is required');
    for (const category of categories) if (!grantedScopes.includes(category)) blockers.push(`authority scope is missing: ${category}`);
    if (review?.passed !== true || !hasEvidence(review.evidence)
      || review.evidence.length !== reviewerFamilies.size
      || new Set(review.evidence.map((ref) => ref.trim())).size !== reviewerFamilies.size) blockers.push('attributable risk review evidence is required');
    const assigned = new Set(plan.assignments.map(({ family }) => family));
    if (plan.independent !== true || reviewerFamilies.size < 2 || reviewerFamilies.size !== review?.reviewerFamilies.length || [...reviewerFamilies].some((family) => !assigned.has(family))) blockers.push('high-risk work requires independent verification from two provider families');
  }
  const base = {
    actionDigest: digest(prompt),
    grantedScopes,
    categories,
    decision: blockers.length ? 'block' as const : 'allow' as const,
    blockers,
    authorityEvidence: hasText(review?.authorityEvidence) ? review.authorityEvidence : '',
    reviewerFamilies: [...reviewerFamilies],
    evidence: textList(review?.evidence) ? [...review.evidence] : [],
  };
  return { ...base, receiptId: digest(base) };
}

export function resolveCodexLedConference(assignments: ConferenceRoleAssignment[], exchanges: ConferenceExchangeReceipt[], converged: boolean): ConferenceResolutionReceipt {
  const lead = assignments.find((assignment) => assignment.responsibility === 'lead-resolution' && assignment.family === 'codex');
  if (!lead) throw new Error('Codex lead resolution assignment is required');
  const reviewerResponsibilities = new Set(assignments.map((assignment) => assignment.responsibility));
  if (!reviewerResponsibilities.has('product-completeness') || !reviewerResponsibilities.has('architecture-verification')) throw new Error('Both conference review responsibilities are required');
  const key = ({ participantId, family, responsibility }: ConferenceRoleAssignment) => JSON.stringify([participantId, family, responsibility]);
  const expected = new Set(assignments.map(key));
  const rounds = new Map<number, Set<string>>();
  for (const { receiptId, ...exchange } of exchanges) {
    const seen = rounds.get(exchange.round) ?? new Set<string>();
    const identity = key(exchange);
    if (!Number.isSafeInteger(exchange.round) || exchange.round < 1 || digest(exchange) !== receiptId ||
      !expected.has(identity) || seen.has(identity)) throw new Error('Invalid or duplicate conference exchange');
    seen.add(identity);
    rounds.set(exchange.round, seen);
  }
  if (!rounds.size || [...rounds.values()].some((seen) => seen.size !== expected.size)) throw new Error('Missing conference exchange');
  const decisions = exchanges.flatMap((exchange) => exchange.decisions);
  const alternatives = exchanges.flatMap((exchange) => exchange.alternatives);
  const disagreements = exchanges.flatMap((exchange) => exchange.disagreements);
  const evidence = [...new Set(exchanges.flatMap((exchange) => exchange.evidence))];
  const unresolvedAssumptions = [...new Set(exchanges.flatMap((exchange) => exchange.unresolvedAssumptions))];
  const base = { lead, exchanges: exchanges.map((exchange) => exchange.receiptId), decisions, alternatives, disagreements, evidence, unresolvedAssumptions, converged };
  return { ...structuredClone(base), receiptId: digest(base) };
}

export async function convergeArchitecture(briefs: StructuredBrief[], critique: (round: number, briefs: StructuredBrief[], prior: Critique[], unresolvedDissent: Critique['dissent']) => Promise<Critique[]>, maxRounds = 4): Promise<FixedPointResult> {
  if (!Number.isSafeInteger(maxRounds) || maxRounds < 1) throw new Error('The critique round limit must be a positive integer');
  if (!briefs.length) throw new Error('Fixed point requires at least one capability-backed brief');
  const rounds: FixedPointResult['rounds'] = [];
  const dissentLedger = new Map<string, Critique['dissent'][number]>();
  let prior: Critique[] = [];
  let unresolvedDissent: Critique['dissent'] = [];
  for (let index = 1; index <= maxRounds; index++) {
    const critiques = structuredClone(await critique(index, structuredClone(briefs), structuredClone(prior), structuredClone(unresolvedDissent)));
    if (!critiques.length) throw new Error('Every critique round requires at least one capability-backed critique');
    const responsibilities = new Set(critiques.map((item) => item.responsibility).filter(Boolean));
    if (responsibilities.size > 0 && !(['lead-resolution', 'product-completeness', 'architecture-verification'] as ConferenceResponsibility[]).every((role) => responsibilities.has(role))) throw new Error('Every critique round must cover all conference responsibilities');
    const materialDeltas = [...new Set(critiques.flatMap((item) => item.materialDeltas).filter(Boolean))];
    for (const item of critiques.flatMap((entry) => entry.dissent)) dissentLedger.set(JSON.stringify([item.topic, item.position]), item);
    rounds.push({ index, critiques, materialDeltas });
    unresolvedDissent = [...dissentLedger.values()].filter((item) => !item.resolutionOwner?.trim() || !item.providerReceipt?.trim());
    if (!materialDeltas.length && !unresolvedDissent.length) return { converged: true, rounds, dissent: [...dissentLedger.values()] };
    prior = critiques;
  }
  return { converged: false, rounds, dissent: [...dissentLedger.values()], blocker: `Architecture retained material deltas or unresolved dissent after ${maxRounds} rounds; OpenSpec compilation is blocked` };
}

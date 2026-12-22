import { createHash, randomUUID } from "node:crypto";
import { closeSync, mkdirSync, openSync, unlinkSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

import { compileHydratedDeliveryScope, type CompiledDeliveryBundle, type HydratedDeliveryScope, type ScopeRequirement } from "./openspec-delivery-compiler.ts";
import { isRecordedInstant } from "./validate-schema-instance.ts";
import type { RunState } from "./orchestration-run-state.ts";

export interface ImprovementCandidate {
  readonly title: string;
  readonly evidence: number;
  readonly expectedValue: number;
  readonly novelty: number;
  readonly reversibility: number;
  readonly verifiability: number;
  readonly cost: number;
  readonly risk: number;
}
export interface ImprovementPolicy {
  readonly confidenceFloor: number;
  readonly valueFloor: number;
  readonly maxCost: number;
  readonly maxWip: number;
  readonly weights?: Partial<Readonly<Record<"evidence" | "expectedValue" | "novelty" | "reversibility" | "verifiability", number>>>;
}
export interface ScoredImprovement extends ImprovementCandidate { readonly fingerprint: string; readonly confidence: number; readonly accepted: boolean; readonly reasons: readonly string[] }

const clamp = (value: number) => Math.max(0, Math.min(1, value));
export function improvementFingerprint(candidate: Pick<ImprovementCandidate, "title">): string {
  const normalized = candidate.title.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
  requireText(normalized, "candidate title");
  return createHash("sha256").update(normalized).digest("hex").slice(0, 16);
}

const defaults = { evidence: .27, expectedValue: .27, novelty: .16, reversibility: .12, verifiability: .18 };
function unit(value: number): boolean { return Number.isFinite(value) && value >= 0 && value <= 1; }
function validatePolicy(policy: ImprovementPolicy) {
  const weights = { ...defaults, ...policy.weights };
  const denominator = Object.values(weights).reduce((sum, weight) => sum + weight, 0);
  if (!Number.isSafeInteger(policy.maxWip) || policy.maxWip < 1 || !unit(policy.confidenceFloor) ||
      !unit(policy.valueFloor) || !Number.isFinite(policy.maxCost) || policy.maxCost < 0 ||
      !Number.isFinite(denominator) || denominator <= 0 ||
      Object.entries(weights).some(([key, value]) => !Object.hasOwn(defaults, key) || !Number.isFinite(value) || value < 0))
    throw new Error("invalid improvement policy or weights");
  return { weights, denominator };
}

function selectionLimit(seen: Set<string>, fingerprint: string, limit: number): string | undefined {
  if (seen.has(fingerprint)) return "duplicate-or-repetitive";
  if (seen.size >= limit) return "wip-cap";
  seen.add(fingerprint);
}

export function scoreImprovement(candidate: ImprovementCandidate, policy: ImprovementPolicy, priorFingerprints: ReadonlySet<string> = new Set()): ScoredImprovement {
  const { weights, denominator } = validatePolicy(policy);
  if (![candidate.evidence, candidate.expectedValue, candidate.novelty, candidate.reversibility, candidate.verifiability, candidate.risk].every(unit) ||
      !Number.isFinite(candidate.cost) || candidate.cost < 0) throw new Error("invalid improvement score inputs");
  const confidence = clamp((candidate.evidence * weights.evidence + candidate.expectedValue * weights.expectedValue + candidate.novelty * weights.novelty + candidate.reversibility * weights.reversibility + candidate.verifiability * weights.verifiability) / denominator - candidate.risk * .2);
  const fingerprint = improvementFingerprint(candidate);
  const reasons: string[] = [];
  if (priorFingerprints.has(fingerprint) || candidate.novelty < .2) reasons.push("duplicate-or-repetitive");
  if (candidate.verifiability < .5) reasons.push("insufficient-verifiability");
  if (candidate.expectedValue < policy.valueFloor) reasons.push("insufficient-value");
  if (candidate.cost > policy.maxCost) reasons.push("budget-threatening");
  if (confidence < policy.confidenceFloor) reasons.push("below-confidence-floor");
  return { ...candidate, fingerprint, confidence, accepted: reasons.length === 0, reasons };
}

export function runImprovementWave(candidates: readonly ImprovementCandidate[], policy: ImprovementPolicy, priorFingerprints: ReadonlySet<string> = new Set()) {
  validatePolicy(policy);
  requireDense(candidates);
  const scored = candidates.map((candidate) => scoreImprovement(candidate, policy, priorFingerprints));
  const seen = new Set<string>();
  const accepted: ScoredImprovement[] = [];
  for (const item of scored.filter(item => item.accepted).sort((a, b) => b.confidence - a.confidence)) {
    const reason = selectionLimit(seen, item.fingerprint, policy.maxWip);
    if (reason) Object.assign(item, { accepted: false, reasons: [reason] });
    else accepted.push(item);
  }
  const ledger = scored.map((item) => ({ ...item, disposition: item.accepted ? "accepted" as const : "rejected-with-evidence" as const }));
  return { accepted, ledger, terminated: accepted.length === 0, reason: accepted.length === 0 ? "no-selection" as const : "candidates-selected" as const };
}

export function runBoundedImprovementRounds(initial: readonly ImprovementCandidate[], proposeNext: (round: number, prior: readonly ScoredImprovement[]) => readonly ImprovementCandidate[], policy: ImprovementPolicy, maxRounds = 5) {
  if (!Number.isSafeInteger(maxRounds) || maxRounds < 1) throw new Error("maxRounds must be a positive safe integer");
  const ledger: ReturnType<typeof runImprovementWave>["ledger"][number][] = [];
  const fingerprints = new Set<string>();
  let candidates = initial;
  let consecutiveNoWinnerRounds = 0;
  for (let round = 1; round <= maxRounds; round += 1) {
    const wave = runImprovementWave(candidates, policy, fingerprints);
    ledger.push(...wave.ledger);
    for (const item of wave.accepted) fingerprints.add(item.fingerprint);
    // The initial list predates the first refresh.
    if (round > 1 && wave.terminated) {
      consecutiveNoWinnerRounds += 1;
      if (consecutiveNoWinnerRounds >= 2) return { rounds: round, terminated: true, reason: "two-refreshed-no-winner-rounds" as const, ledger };
    } else consecutiveNoWinnerRounds = 0;
    if (round < maxRounds) candidates = proposeNext(round, wave.accepted);
  }
  return { rounds: maxRounds, terminated: false, reason: "round-cap" as const, ledger };
}

export type ImprovementAuthorityDecision = "allowed" | "blocked" | "requires-external-authority";
export interface DurableImprovementCandidate extends ImprovementCandidate {
  readonly id: string;
  readonly summary: string;
  readonly evidenceIds: readonly string[];
  readonly authority: { readonly decision: ImprovementAuthorityDecision; readonly evidenceIds: readonly string[] };
  readonly verification: { readonly method: string; readonly objective: boolean };
  readonly conflictsWith: readonly string[];
  readonly affectedPaths: readonly string[];
  readonly packages: readonly string[];
  readonly acceptanceCriteria: readonly string[];
}
export interface RankedImprovementCandidate extends DurableImprovementCandidate {
  readonly fingerprint: string;
  readonly confidence: number;
  readonly rank: number;
  readonly disposition: "accepted" | "rejected";
  readonly reasons: readonly string[];
  readonly requirementId: string | null;
  readonly taskId: string | null;
}
export interface ImprovementPhaseState {
  readonly schemaVersion: 1;
  readonly phase: "post-request-improvement";
  readonly runId: string;
  readonly runStateDigest: string;
  readonly changeId: string;
  readonly sourceRevision: string;
  readonly evaluatedAt: string;
  readonly policy: ImprovementPolicy;
  readonly candidates: readonly DurableImprovementCandidate[];
  readonly priorAcceptedFingerprints?: readonly string[];
  readonly rankedCandidates: readonly RankedImprovementCandidate[];
  readonly stateDigest: string;
}

export interface ImprovementRefreshSnapshot {
  /** Optional for historical offline records. Live orchestration always supplies the verified commit. */
  readonly sourceRevision?: string;
  readonly evidenceIds: readonly string[];
  readonly coverageIds: readonly string[];
  readonly refreshedAt: string;
}
export interface ImprovementConvergenceRound extends ImprovementRefreshSnapshot {
  readonly round: number;
  readonly refreshDigest: string;
  readonly candidateIds: readonly string[];
  readonly winnerIds: readonly string[];
  readonly consecutiveNoWinnerRounds: number;
  readonly disposition: "work-reopened" | "work-continues" | "no-winner" | "converged";
  readonly receiptDigest: string;
}
export interface ImprovementConvergenceReopening extends ImprovementRefreshSnapshot {
  readonly afterRound: number;
  readonly refreshDigest: string;
  readonly receiptDigest: string;
}
export interface ImprovementConvergenceState {
  readonly schemaVersion: 1;
  readonly phaseStateDigest: string;
  readonly runId: string;
  readonly status: "open" | "converged";
  readonly consecutiveNoWinnerRounds: number;
  readonly resetRoundOffsets: readonly number[];
  readonly reopenings: readonly ImprovementConvergenceReopening[];
  readonly rounds: readonly ImprovementConvergenceRound[];
  readonly stateDigest: string;
}

function canonical(value: unknown): string {
  if (Array.isArray(value) && !dense(value)) throw new Error("sparse or missing improvement state entry");
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") return `{${Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => `${JSON.stringify(key)}:${canonical(item)}`).join(",")}}`;
  return JSON.stringify(value);
}
function phaseDigest(state: Omit<ImprovementPhaseState, "stateDigest"> | ImprovementPhaseState): string {
  const { stateDigest: _ignored, ...payload } = state as ImprovementPhaseState;
  return `sha256:${createHash("sha256").update(canonical(payload)).digest("hex")}`;
}
function convergenceDigest(state: Omit<ImprovementConvergenceState, "stateDigest"> | ImprovementConvergenceState): string {
  const { stateDigest: _ignored, ...payload } = state as ImprovementConvergenceState;
  return `sha256:${createHash("sha256").update(canonical(payload)).digest("hex")}`;
}
function requireText(value: string, label: string): void { if (typeof value !== "string" || !value.trim()) throw new Error(`${label} is required`); }
function isImprovementRevision(value: unknown): value is string {
  return typeof value === "string" && /^(?!0{40})[a-f0-9]{40}$/.test(value);
}
function dense(items: readonly unknown[]): boolean {
  if (!Array.isArray(items)) return false;
  for (let index = 0; index < items.length; index++) {
    if (!Object.hasOwn(items, index) || items[index] == null) return false;
  }
  return true;
}
function requireDense(items: readonly unknown[]) {
  if (!dense(items)) throw new Error("invalid improvement candidate list");
}
function hasText(items: readonly string[]): boolean {
  return dense(items) && items.length > 0 && items.every(value => typeof value === "string" && value.trim().length > 0);
}
function traceToken(candidate: DurableImprovementCandidate): string {
  return improvementFingerprint(candidate).toUpperCase();
}

export function evaluateImprovementPhase(input: {
  runId: string; runStateDigest: string; changeId: string; sourceRevision: string; evaluatedAt: string;
  candidates: readonly DurableImprovementCandidate[]; policy: ImprovementPolicy;
  priorFingerprints?: ReadonlySet<string>;
}): ImprovementPhaseState {
  requireText(input.runId, "runId"); requireText(input.changeId, "changeId"); requireText(input.evaluatedAt, "evaluatedAt");
  if (!isRecordedInstant(input.evaluatedAt)) throw new Error("invalid evaluation timestamp");
  if (typeof input.runStateDigest !== "string" || !/^sha256:[a-f0-9]{64}$/.test(input.runStateDigest)) throw new Error("runStateDigest must bind an exact orchestration state");
  if (!isImprovementRevision(input.sourceRevision)) throw new Error("sourceRevision must be an exact 40-character commit");
  validatePolicy(input.policy);
  const prior = new Set(input.priorFingerprints);
  const ids = new Set<string>();
  requireDense(input.candidates);
  const evaluated = input.candidates.map((candidate) => {
    requireText(candidate.id, "candidate id"); requireText(candidate.summary, `summary for ${candidate.id}`);
    if (ids.has(candidate.id)) throw new Error(`duplicate improvement candidate: ${candidate.id}`); ids.add(candidate.id);
    for (const list of [candidate.evidenceIds, candidate.authority.evidenceIds, candidate.affectedPaths,
      candidate.acceptanceCriteria, candidate.conflictsWith, candidate.packages]) {
      requireDense(list);
      if (list.some(item => typeof item !== "string")) throw new Error("invalid improvement candidate list entry");
    }
    const scored = scoreImprovement(candidate, input.policy, prior);
    const reasons = [...scored.reasons];
    if (!hasText(candidate.evidenceIds)) reasons.push("missing-candidate-evidence");
    if (candidate.authority.decision !== "allowed") reasons.push(`authority-${candidate.authority.decision}`);
    if (!hasText(candidate.authority.evidenceIds)) reasons.push("missing-authority-evidence");
    if (candidate.conflictsWith.length) reasons.push("conflicting-candidate");
    if (candidate.verification.objective !== true || !candidate.verification.method.trim()) reasons.push("verification-not-objective");
    if (!hasText(candidate.affectedPaths) || !hasText(candidate.acceptanceCriteria)) reasons.push("incomplete-delivery-scope");
    const uniqueReasons = [...new Set(reasons)];
    return { ...candidate, fingerprint: scored.fingerprint, confidence: scored.confidence, disposition: uniqueReasons.length ? "rejected" as const : "accepted" as const, reasons: uniqueReasons };
  }).sort((a, b) => b.confidence - a.confidence || a.id.localeCompare(b.id));
  const admitted = new Set<string>();
  const rankedCandidates: RankedImprovementCandidate[] = evaluated.map((candidate, index) => {
    const limit = candidate.disposition === "accepted" ? selectionLimit(admitted, candidate.fingerprint, input.policy.maxWip) : undefined;
    const disposition = limit ? "rejected" as const : candidate.disposition;
    const reasons = limit ? [...candidate.reasons, limit] : candidate.reasons;
    const token = traceToken(candidate);
    return { ...candidate, rank: index + 1, disposition, reasons, requirementId: disposition === "accepted" ? `REQ-IMPROV-${token}` : null, taskId: disposition === "accepted" ? `TASK-IMPROV-${token}` : null };
  });
  const payload = {
    schemaVersion: 1 as const, phase: "post-request-improvement" as const,
    runId: input.runId, runStateDigest: input.runStateDigest, changeId: input.changeId,
    sourceRevision: input.sourceRevision, evaluatedAt: input.evaluatedAt,
    policy: structuredClone(input.policy), candidates: structuredClone(input.candidates),
    ...(prior.size ? { priorAcceptedFingerprints: [...prior].sort() } : {}),
    rankedCandidates: structuredClone(rankedCandidates),
  };
  return { ...payload, stateDigest: phaseDigest(payload) };
}

export function evaluateImprovementPhaseForRun(runState: RunState, input: Omit<Parameters<typeof evaluateImprovementPhase>[0], "runId" | "runStateDigest" | "changeId">): ImprovementPhaseState {
  if (runState.phase !== "complete") throw new Error("post-request improvement requires a completed orchestration run");
  return evaluateImprovementPhase({ ...input, runId: runState.runId, runStateDigest: runState.stateDigest, changeId: runState.changeId });
}

export function verifyImprovementPhase(state: ImprovementPhaseState): void {
  if (phaseDigest(state) !== state.stateDigest) throw new Error("improvement phase state digest mismatch");
  const replay = evaluateImprovementPhase({
    runId: state.runId, runStateDigest: state.runStateDigest, changeId: state.changeId,
    sourceRevision: state.sourceRevision, evaluatedAt: state.evaluatedAt,
    candidates: state.candidates, policy: state.policy,
    priorFingerprints: new Set(state.priorAcceptedFingerprints),
  });
  if (replay.stateDigest !== state.stateDigest) throw new Error("improvement phase ranking replay mismatch");
}

function saveSnapshot(path: string, state: ImprovementPhaseState | ImprovementConvergenceState): void {
  const data = JSON.stringify(state, null, 2) + "\n";
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const temporary = path + "." + randomUUID() + ".tmp";
  const fd = openSync(temporary, "wx", 0o600);
  try {
    try { writeFileSync(fd, data); } finally { closeSync(fd); }
    renameSync(temporary, path);
  } catch (error) {
    unlinkSync(temporary);
    throw error;
  }
}

export function saveImprovementPhase(path: string, state: ImprovementPhaseState): void {
  verifyImprovementPhase(state);
  saveSnapshot(path, state);
}
export function loadImprovementPhase(path: string): ImprovementPhaseState {
  const state = JSON.parse(readFileSync(path, "utf8")) as ImprovementPhaseState; verifyImprovementPhase(state); return state;
}

export function createImprovementConvergenceState(phase: ImprovementPhaseState): ImprovementConvergenceState {
  verifyImprovementPhase(phase);
  return initialConvergence(phase.stateDigest, phase.runId);
}
function initialConvergence(phaseStateDigest: string, runId: string): ImprovementConvergenceState {
  const payload = { schemaVersion: 1 as const, phaseStateDigest, runId, status: "open" as const, consecutiveNoWinnerRounds: 0, resetRoundOffsets: [0], reopenings: [], rounds: [] };
  return { ...payload, stateDigest: convergenceDigest(payload) };
}

function checkIds(ids: readonly string[], label: string) {
  if (!Array.isArray(ids) || (ids.length && !hasText(ids)) || new Set(ids).size !== ids.length)
    throw new Error(`invalid or duplicate ${label} IDs`);
}
function checkRefresh(state: ImprovementConvergenceState, refresh: ImprovementRefreshSnapshot) {
  checkIds(refresh.evidenceIds, "evidence");
  checkIds(refresh.coverageIds, "coverage");
  if (!refresh.evidenceIds.length || !refresh.coverageIds.length) throw new Error("refresh requires evidence and coverage");
  const previous = state.reopenings.at(-1)?.afterRound === state.rounds.length ? state.reopenings.at(-1) : state.rounds.at(-1);
  if (refresh.sourceRevision === undefined) {
    if (previous?.sourceRevision !== undefined) throw new Error("missing improvement refresh revision");
  } else if (!isImprovementRevision(refresh.sourceRevision)) {
    throw new Error("invalid improvement refresh revision");
  }
  if (typeof refresh.refreshedAt !== "string" || !isRecordedInstant(refresh.refreshedAt) ||
      (previous && Date.parse(refresh.refreshedAt) <= Date.parse(previous.refreshedAt)))
    throw new Error("refresh timestamp must advance");
}

function snapshotFields({ evidenceIds, coverageIds, refreshedAt, sourceRevision }: ImprovementRefreshSnapshot) {
  return {
    evidenceIds: [...evidenceIds], coverageIds: [...coverageIds], refreshedAt,
    ...(sourceRevision !== undefined && { sourceRevision }),
  };
}

function refreshIdentity({ evidenceIds, coverageIds, sourceRevision }: ImprovementRefreshSnapshot) {
  const identity = {
    evidenceIds: [...evidenceIds].sort(), coverageIds: [...coverageIds].sort(),
    ...(sourceRevision !== undefined && { sourceRevision }),
  };
  return `sha256:${createHash("sha256").update(canonical(identity)).digest("hex")}`;
}

interface RoundInput extends ImprovementRefreshSnapshot { candidateIds: readonly string[]; winnerIds: readonly string[] }
export function recordImprovementConvergenceRound(state: ImprovementConvergenceState, input: RoundInput): ImprovementConvergenceState {
  verifyImprovementConvergenceState(state);
  return appendRound(state, input);
}
function appendRound(state: ImprovementConvergenceState, input: RoundInput): ImprovementConvergenceState {
  if (state.status === "converged") throw new Error("converged improvement state requires new evidence before another round");
  checkRefresh(state, input);
  checkIds(input.candidateIds, "candidate");
  checkIds(input.winnerIds, "winner");
  const ids = new Set(input.candidateIds);
  if (input.winnerIds.some(id => !ids.has(id))) throw new Error("winner absent from candidates");
  const refreshDigest = refreshIdentity(input);
  const priorRefresh = state.rounds.at(-1)?.refreshDigest;
  const refreshChanged = Boolean(priorRefresh && priorRefresh !== refreshDigest);
  const hasWinners = input.winnerIds.length > 0;
  const consecutiveNoWinnerRounds = hasWinners ? 0 : (refreshChanged ? 1 : state.consecutiveNoWinnerRounds + 1);
  const status = consecutiveNoWinnerRounds >= 2 ? "converged" as const : "open" as const;
  const disposition = status === "converged" ? "converged" as const : hasWinners ? "work-continues" as const : refreshChanged ? "work-reopened" as const : "no-winner" as const;
  const roundPayload = {
    round: state.rounds.length + 1, ...snapshotFields(input), refreshDigest,
    candidateIds: [...input.candidateIds], winnerIds: [...input.winnerIds], consecutiveNoWinnerRounds, disposition,
  };
  const round: ImprovementConvergenceRound = { ...roundPayload, receiptDigest: `sha256:${createHash("sha256").update(canonical({ priorStateDigest: state.stateDigest, ...roundPayload })).digest("hex")}` };
  const payload = { ...state, status, consecutiveNoWinnerRounds, rounds: [...state.rounds, round] };
  const { stateDigest: _ignored, ...withoutDigest } = payload;
  return { ...withoutDigest, stateDigest: convergenceDigest(withoutDigest) };
}

export function reopenImprovementConvergence(state: ImprovementConvergenceState, refresh: ImprovementRefreshSnapshot): ImprovementConvergenceState {
  verifyImprovementConvergenceState(state);
  return appendReopening(state, refresh);
}
function appendReopening(state: ImprovementConvergenceState, refresh: ImprovementRefreshSnapshot): ImprovementConvergenceState {
  if (state.status !== "converged") throw new Error("only converged work can reopen");
  const nextRefresh = refreshIdentity(refresh);
  if (nextRefresh === state.rounds.at(-1)?.refreshDigest) throw new Error("unchanged evidence cannot reopen converged improvement work");
  checkRefresh(state, refresh);
  const reopeningPayload = { afterRound: state.rounds.length, ...snapshotFields(refresh), refreshDigest: nextRefresh };
  const reopening: ImprovementConvergenceReopening = { ...reopeningPayload, receiptDigest: `sha256:${createHash("sha256").update(canonical({ priorStateDigest: state.stateDigest, ...reopeningPayload })).digest("hex")}` };
  const payload = { ...state, status: "open" as const, consecutiveNoWinnerRounds: 0, resetRoundOffsets: [...state.resetRoundOffsets, state.rounds.length], reopenings: [...state.reopenings, reopening] };
  const { stateDigest: _ignored, ...withoutDigest } = payload;
  return { ...withoutDigest, stateDigest: convergenceDigest(withoutDigest) };
}

export function verifyImprovementConvergenceState(state: ImprovementConvergenceState): void {
  if (convergenceDigest(state) !== state.stateDigest) throw new Error("improvement convergence state digest mismatch");
  // Replay from the bound phase so every receipt includes the correct predecessor.
  let cursor = initialConvergence(state.phaseStateDigest, state.runId);
  let offset = 0;
  for (const round of state.rounds) {
    cursor = appendRound(cursor, round);
    const reopening = state.reopenings[offset];
    if (reopening?.afterRound === cursor.rounds.length) {
      cursor = appendReopening(cursor, reopening);
      offset++;
    }
  }
  if (cursor.stateDigest !== state.stateDigest) throw new Error("improvement convergence receipt replay mismatch");
}

export function saveImprovementConvergenceState(path: string, state: ImprovementConvergenceState): void {
  verifyImprovementConvergenceState(state);
  saveSnapshot(path, state);
}
export function loadImprovementConvergenceState(path: string): ImprovementConvergenceState {
  const state = JSON.parse(readFileSync(path, "utf8")) as ImprovementConvergenceState; verifyImprovementConvergenceState(state); return state;
}

export function acceptedImprovementRequirements(state: ImprovementPhaseState): ScopeRequirement[] {
  verifyImprovementPhase(state);
  return state.rankedCandidates.filter((candidate) => candidate.disposition === "accepted").map((candidate) => {
    const scenarioId = `SCN-IMPROV-${traceToken(candidate)}`;
    return {
      id: candidate.requirementId!, title: candidate.title, observableBehavior: candidate.summary,
      decisions: [`Promoted from post-request improvement rank ${candidate.rank}; evidence: ${candidate.evidenceIds.join(", ")}; authority: ${candidate.authority.evidenceIds.join(", ")}.`],
      scenarios: [{ id: scenarioId, title: `${candidate.title} is observably verified`, when: "The promoted improvement is implemented", then: candidate.verification.method }],
      tasks: [{ id: candidate.taskId!, title: `Implement ${candidate.title}`, owner: "delivery owner", dependencies: [], affectedPaths: [...candidate.affectedPaths], packages: [...candidate.packages], acceptanceCriteria: [...candidate.acceptanceCriteria], expectedEvidence: [{ kind: "behavior", strength: "controlled", description: candidate.verification.method }, { kind: "verification", strength: "local", description: `Objective verification for ${candidate.id}` }], scenarioIds: [scenarioId], releaseRequired: false, productionRequired: false }],
    };
  });
}

export function compileAcceptedImprovements(state: ImprovementPhaseState, baseScope: Omit<HydratedDeliveryScope, "changeId" | "sourceRevision" | "requirements"> & { requirements?: readonly ScopeRequirement[] }, schema: Record<string, unknown>): CompiledDeliveryBundle {
  const promoted = acceptedImprovementRequirements(state);
  if (!promoted.length) throw new Error("no justified improvement candidates are eligible for compilation");
  return compileHydratedDeliveryScope({ ...baseScope, changeId: state.changeId, sourceRevision: state.sourceRevision, requirements: [...(baseScope.requirements ?? []), ...promoted] }, schema);
}

import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { lstatSync, readdirSync, symlinkSync, mkdtempSync, rmSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";

import {
  runImprovementWave,
  acceptedImprovementRequirements,
  compileAcceptedImprovements,
  createImprovementConvergenceState,
  evaluateImprovementPhase,
  evaluateImprovementPhaseForRun,
  loadImprovementPhase,
  loadImprovementConvergenceState,
  recordImprovementConvergenceRound,
  reopenImprovementConvergence,
  verifyImprovementConvergenceState,
  saveImprovementPhase,
  saveImprovementConvergenceState,
  type DurableImprovementCandidate,
} from "../bin/recursive-improvement.ts";
import { createModelImprovementReview } from "../bin/model-improvement-review.ts";
import { createRunState } from "../bin/orchestration-run-state.ts";

const fixture = JSON.parse(readFileSync(new URL("../fixtures/orchestration/improvement-phase/candidates.json", import.meta.url), "utf8")) as {
  runId: string; runStateDigest: string; changeId: string; sourceRevision: string; evaluatedAt: string;
  policy: { confidenceFloor: number; valueFloor: number; maxCost: number; maxWip: number };
  candidates: DurableImprovementCandidate[];
};
const deliverySchema = JSON.parse(readFileSync(new URL("../schemas/delivery-trace.schema.json", import.meta.url), "utf8"));
const convergenceFixture = JSON.parse(readFileSync(new URL("../fixtures/orchestration/improvement-phase/convergence-rounds.json", import.meta.url), "utf8"));

describe("persisted post-request improvement phase", () => {
  it("ranks evidence-backed candidates and rejects authority or decision conflicts", () => {
    const state = evaluateImprovementPhase(fixture);
    assert.equal(state.phase, "post-request-improvement");
    assert.match(state.stateDigest, /^sha256:[a-f0-9]{64}$/);
    assert.deepEqual(state.rankedCandidates.map(({ rank }) => rank), [1, 2, 3]);
    assert.equal(state.rankedCandidates.filter(({ disposition }) => disposition === "accepted").length, 1);
    assert.equal(state.rankedCandidates.find(({ id }) => id === "IMPROVEMENT-EXTERNAL-DEPLOY")?.reasons.includes("authority-requires-external-authority"), true);
    assert.equal(state.rankedCandidates.find(({ id }) => id === "IMPROVEMENT-CONFLICT")?.reasons.includes("conflicting-candidate"), true);
  });

  it("persists digest-bound state and detects mutation", (t) => {
    const directory = mkdtempSync(join(tmpdir(), "improvement-phase-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    const path = join(directory, "state.json");
    saveImprovementPhase(path, evaluateImprovementPhase(fixture));
    assert.equal(loadImprovementPhase(path).runId, fixture.runId);
    const tampered = JSON.parse(readFileSync(path, "utf8")); tampered.rankedCandidates[0].cost = 0;
    writeFileSync(path, JSON.stringify(tampered));
    assert.throws(() => loadImprovementPhase(path), /digest mismatch/);
  });

  it("promotes only accepted candidates into proposed delivery traces", () => {
    const state = evaluateImprovementPhase(fixture);
    const requirements = acceptedImprovementRequirements(state);
    assert.equal(requirements.length, 1);
    assert.equal(requirements[0].id, state.rankedCandidates.find(({ disposition }) => disposition === "accepted")?.requirementId);
    const bundle = compileAcceptedImprovements(state, {
      title: "Post-request improvements", summary: "Evidence-backed improvements promoted after requested delivery.",
      architectIdentity: "assigned architect", evidenceIds: ["EVIDENCE:RETRY-GAP"],
    }, deliverySchema);
    assert.equal(bundle.ledger.changeId, fixture.changeId);
    assert.equal(bundle.ledger.sourceRevision, fixture.sourceRevision);
    assert.equal(bundle.ledger.records.length, 1);
    assert.equal(bundle.ledger.records[0].implementation.state, "proposed");
    assert.equal(bundle.ledger.records[0].requirement.id, requirements[0].id);
    assert.doesNotMatch(bundle.ledger.records[0].requirement.id, /EXTERNAL/);
  });

  it("refuses candidates without objective verification or evidence", () => {
    const unsafe = { ...fixture.candidates[0], id: "IMPROVEMENT-UNVERIFIED", evidenceIds: [], verification: { method: "", objective: false } };
    const state = evaluateImprovementPhase({ ...fixture, candidates: [unsafe] });
    assert.equal(state.rankedCandidates[0].disposition, "rejected");
    assert.deepEqual(state.rankedCandidates[0].reasons.filter((reason) => reason.startsWith("missing-") || reason.startsWith("verification-")), ["missing-candidate-evidence", "verification-not-objective"]);
  });

  it("does not attach the post-request phase before its orchestration run completes", () => {
    const run = createRunState(fixture.runId, fixture.changeId);
    assert.throws(() => evaluateImprovementPhaseForRun(run, {
      sourceRevision: fixture.sourceRevision, evaluatedAt: fixture.evaluatedAt,
      policy: fixture.policy, candidates: fixture.candidates,
    }), /completed orchestration run/);
  });

  it("converges only after two separately refreshed no-winner rounds", () => {
    let convergence = createImprovementConvergenceState(evaluateImprovementPhase(fixture));
    convergence = recordImprovementConvergenceRound(convergence, convergenceFixture.stableNoWinnerRounds[0]);
    assert.equal(convergence.status, "open");
    assert.equal(convergence.consecutiveNoWinnerRounds, 1);
    convergence = recordImprovementConvergenceRound(convergence, convergenceFixture.stableNoWinnerRounds[1]);
    assert.equal(convergence.status, "converged");
    assert.equal(convergence.consecutiveNoWinnerRounds, 2);
    assert.notEqual(convergence.rounds[0].receiptDigest, convergence.rounds[1].receiptDigest);
  });

  it("new evidence reopens work and resets the no-winner streak", () => {
    let convergence = createImprovementConvergenceState(evaluateImprovementPhase(fixture));
    for (const round of convergenceFixture.newEvidenceRounds) convergence = recordImprovementConvergenceRound(convergence, round);
    assert.equal(convergence.rounds[1].disposition, "work-continues");
    assert.equal(convergence.rounds[2].consecutiveNoWinnerRounds, 1);
    assert.equal(convergence.status, "converged");
  });

  it("a changed evidence refresh cannot serve as the second no-winner round", () => {
    let convergence = createImprovementConvergenceState(evaluateImprovementPhase(fixture));
    convergence = recordImprovementConvergenceRound(convergence, convergenceFixture.stableNoWinnerRounds[0]);
    convergence = recordImprovementConvergenceRound(convergence, { ...convergenceFixture.stableNoWinnerRounds[1], evidenceIds: ["EVIDENCE:BASELINE", "EVIDENCE:NEW"] });
    assert.equal(convergence.status, "open");
    assert.equal(convergence.consecutiveNoWinnerRounds, 1);
    assert.equal(convergence.rounds.at(-1)?.disposition, "work-reopened");
  });

  it("persists convergence and requires genuinely changed evidence to reopen it", (t) => {
    let convergence = createImprovementConvergenceState(evaluateImprovementPhase(fixture));
    for (const round of convergenceFixture.stableNoWinnerRounds) convergence = recordImprovementConvergenceRound(convergence, round);
    assert.throws(() => reopenImprovementConvergence(convergence, convergenceFixture.stableNoWinnerRounds[1]), /unchanged evidence/);
    convergence = reopenImprovementConvergence(convergence, { evidenceIds: ["EVIDENCE:BASELINE", "EVIDENCE:LATE"], coverageIds: ["COVERAGE:RUNTIME"], refreshedAt: "2026-11-25T15:00:00.000Z" });
    assert.equal(convergence.status, "open");
    assert.equal(convergence.consecutiveNoWinnerRounds, 0);
    const directory = mkdtempSync(join(tmpdir(), "improvement-convergence-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    const path = join(directory, "state.json"); saveImprovementConvergenceState(path, convergence);
    const persisted = loadImprovementConvergenceState(path);
    assert.equal(persisted.resetRoundOffsets.at(-1), 2);
    assert.deepEqual(persisted.reopenings[0].evidenceIds, ["EVIDENCE:BASELINE", "EVIDENCE:LATE"]);
  });
});


it("supplies reuse citations to same-run review while the host retains admission", async () => {
  const findings = [{ destination: "theme.tools" as const, proposalPath: "openspec/changes/share-helper/proposal.md", evidence: ["abc123:src/helper.ts"] }];
  const input = { round: 1, contracts: [], executions: [], reuseExtractions: [{ ownerSession: "reviewer", reviewedContractDigest: "contract", findings }] };
  let proposedEvidence: string[] = [];
  let launcher = "approved: ";
  const review = createModelImprovementReview({
    async provider(_family, request) {
      const { evidence } = JSON.parse(request.split("\n").at(-1)!);
      const [id] = Object.keys(evidence).filter((key) => key.startsWith("reuse:"));
      assert.ok(id);
      assert.deepEqual(JSON.parse(evidence[id]), {
        destination: "theme.tools", proposalPath: findings[0].proposalPath, citations: findings[0].evidence, reviewedContractDigest: "contract",
      });
      return { launcher, sessionId: "review", output: '```json\n' + JSON.stringify([{ title: "Share helper", summary: "Extract the helper", evidenceIds: [id], acceptance: "Both callers share one implementation" }]) + '\n```' };
    },
    async snapshot() {
      return {
        next: { prompt: "Review the helper", checkout: "/fixture", changeId: "next", sourceRevision: "base", trustedAuthoritySourceDigest: "authority", requiredEvidence: [], specialists: [], approvedResearchRails: [] },
        policy: fixture.policy, refresh: { evidenceIds: ["local"], coverageIds: ["reuse"], refreshedAt: fixture.evaluatedAt }, excerpts: { local: "Integration is clean" },
      };
    },
    async assess(suggestion) { proposedEvidence = suggestion.evidenceIds; return undefined; },
  });
  await assert.rejects(review(input), /approved provider session/);
  assert.equal(proposedEvidence.length, 0);
  launcher = "approved:test";
  const result = await review(input);
  assert.deepEqual(result.candidates, []);
  assert.deepEqual(result.refresh.evidenceIds, ["local", ...proposedEvidence]);
  assert.ok(proposedEvidence[0]?.startsWith("reuse:"));
  assert.equal(result.reviewReceipt?.sessionId, "review");
  assert.equal(result.reviewReceipt?.launcher, "approved:test");
  assert.match(result.reviewReceipt?.requestDigest ?? "", /^sha256:[a-f0-9]{64}$/);
  assert.match(result.reviewReceipt?.responseDigest ?? "", /^sha256:[a-f0-9]{64}$/);
  assert.deepEqual(result.reviewReceipt?.evidenceIds, result.refresh.evidenceIds);
});

it("admits distinct trace IDs and snapshots nested inputs", () => {
  const first = structuredClone(fixture.candidates[0]);
  const other = { ...first, id: "other", title: first.title.toUpperCase(), risk: .15 };
  const state = evaluateImprovementPhase({ ...fixture, candidates: [other, first] });
  assert.deepEqual(state.rankedCandidates[1].reasons, ["duplicate-or-repetitive"]);
  assert.equal(state.rankedCandidates[1].taskId, null);
  Object.assign(first, { evidenceIds: [] });
  Object.assign(first.authority, { evidenceIds: [] });
  assert.equal(acceptedImprovementRequirements(state).length, 1);
});

it("rejects blank evidence, replayed timestamps, unrelated winners and premature reopening", () => {
  const candidate = { ...fixture.candidates[0], evidenceIds: [" "] };
  assert.equal(evaluateImprovementPhase({ ...fixture, candidates: [candidate] }).rankedCandidates[0].disposition, "rejected");
  const initial = createImprovementConvergenceState(evaluateImprovementPhase(fixture));
  const [first, second] = convergenceFixture.stableNoWinnerRounds;
  const one = recordImprovementConvergenceRound(initial, first);
  assert.throws(() => recordImprovementConvergenceRound(one, first), /timestamp/);
  assert.throws(() => recordImprovementConvergenceRound(one, { ...second, winnerIds: ["missing"] }), /winner/);
  assert.throws(() => reopenImprovementConvergence(one, { ...second, coverageIds: ["new"] }), /converged/);
  const done = recordImprovementConvergenceRound(one, second);
  assert.throws(() => reopenImprovementConvergence(done, { ...second, evidenceIds: ["a", "a"] }), /duplicate/);
  const open = reopenImprovementConvergence(done, { ...second, evidenceIds: ["new"], refreshedAt: "2026-11-26T00:00:00Z" });
  assert.throws(() => recordImprovementConvergenceRound(open, second), /timestamp/);
});

it("replays the nested receipt even when the enclosing digest was recalculated", () => {
  const state = recordImprovementConvergenceRound(createImprovementConvergenceState(evaluateImprovementPhase(fixture)), convergenceFixture.stableNoWinnerRounds[0]);
  const { stateDigest, ...payload } = state;
  const keys = new Set<string>();
  JSON.stringify(payload, (key, value) => { keys.add(key); return value; });
  const digest = () => "sha256:" + createHash("sha256").update(JSON.stringify(payload, [...keys].sort((a,b) => a.localeCompare(b)))).digest("hex");
  assert.equal(digest(), stateDigest);
  Object.assign(payload.rounds[0], { receiptDigest: "sha256:" + "a".repeat(64) });
  assert.throws(() => verifyImprovementConvergenceState({ ...payload, stateDigest: digest() }), /receipt replay/);
});

function rehashPhase(state: ReturnType<typeof evaluateImprovementPhase>) {
  const { stateDigest, ...payload } = state;
  const keys = new Set<string>();
  JSON.stringify(payload, (key, value) => { keys.add(key); return value; });
  const hash = () => "sha256:" + createHash("sha256").update(JSON.stringify(payload, [...keys].sort((a, b) => a.localeCompare(b)))).digest("hex");
  assert.equal(hash(), stateDigest);
  return () => ({ ...payload, stateDigest: hash() });
}

for (const mutation of ["drop rejected", "alter accepted", "alter input", "attach rejected trace"]) {
  it("rejects a recomputed phase digest after " + mutation, () => {
    const state = evaluateImprovementPhase(fixture);
    const rehash = rehashPhase(state);
    const accepted = state.rankedCandidates.find(row => row.disposition === "accepted")!;
    const rejected = state.rankedCandidates.find(row => row.disposition === "rejected")!;
    if (mutation === "drop rejected") Object.assign(state.rankedCandidates, { length: 2 });
    if (mutation === "alter accepted") Object.assign(accepted, { affectedPaths: ["unrelated.ts"] });
    if (mutation === "alter input") Object.assign(state.candidates[0], { authority: rejected.authority, cost: 10 });
    if (mutation === "attach rejected trace") Object.assign(rejected, { taskId: accepted.taskId });
    assert.throws(() => acceptedImprovementRequirements(rehash()), /replay/);
  });
}

it("persists a stable prior fingerprint set without retaining caller references", (t) => {
  const fingerprint = evaluateImprovementPhase(fixture).rankedCandidates[0].fingerprint;
  const priorFingerprints = new Set([fingerprint, "0000000000000000"]);
  const state = evaluateImprovementPhase({ ...fixture, priorFingerprints });
  priorFingerprints.clear();
  assert.equal(acceptedImprovementRequirements(state).length, 0);
  const directory = mkdtempSync(join(tmpdir(), "improvement-replay-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const path = join(directory, "phase.json");
  saveImprovementPhase(path, state);
  const saved = loadImprovementPhase(path);
  assert.deepEqual(saved.priorAcceptedFingerprints, ["0000000000000000", fingerprint]);
  const rehash = rehashPhase(saved);
  Object.assign(saved.priorAcceptedFingerprints!, { length: 1 });
  assert.throws(() => acceptedImprovementRequirements(rehash()), /replay/);
});

it("requires an actual calendar instant for evaluating candidates", () => {
  assert.throws(() => evaluateImprovementPhase({ ...fixture, evaluatedAt: "2026-02-29T00:00:00Z" }), /timestamp/);
  assert.doesNotThrow(() => evaluateImprovementPhase({ ...fixture, evaluatedAt: "2028-02-29T00:00:00Z" }));
});

it("rejects impossible refresh dates even if Date.parse normalizes them", () => {
  const initial = createImprovementConvergenceState(evaluateImprovementPhase(fixture));
  const refresh = { ...convergenceFixture.stableNoWinnerRounds[0], refreshedAt: "2027-02-30T00:00:00Z" };
  assert.throws(() => recordImprovementConvergenceRound(initial, refresh), /timestamp/);
});

it("binds review streaks and reopenings to revisions while replaying legacy receipts", () => {
  const initial = createImprovementConvergenceState(evaluateImprovementPhase(fixture));
  const [first, second] = convergenceFixture.stableNoWinnerRounds;
  const legacy = recordImprovementConvergenceRound(recordImprovementConvergenceRound(initial, first), second);
  assert.equal(legacy.stateDigest, "sha256:6e374edcae80d33783c79fe4c2c145d24836ece737e122646b9fa60f6cdb2a62");
  assert.throws(() => recordImprovementConvergenceRound(initial, { ...first, sourceRevision: "HEAD" }), /revision/i);
  const one = recordImprovementConvergenceRound(initial, { ...first, sourceRevision: "a".repeat(40) });
  assert.throws(() => recordImprovementConvergenceRound(one, second), /revision/i);
  const next = { ...second, sourceRevision: "b".repeat(40) };
  const two = recordImprovementConvergenceRound(one, next);
  assert.equal(two.status, "open");
  const done = recordImprovementConvergenceRound(two, { ...next, refreshedAt: "2026-11-26T00:00:00Z" });
  assert.equal(done.status, "converged");
  const reopened = reopenImprovementConvergence(done, { ...next, sourceRevision: "c".repeat(40), refreshedAt: "2026-11-27T00:00:00Z" });
  assert.equal(reopened.status, "open");
  verifyImprovementConvergenceState(JSON.parse(JSON.stringify(reopened)));
});

it("requires dense candidate lists before counting a no-winner wave", () => {
  const candidates = new Array<DurableImprovementCandidate>(1);
  assert.throws(() => runImprovementWave(candidates, fixture.policy), /candidate/);
  assert.throws(() => evaluateImprovementPhase({ ...fixture, candidates }), /candidate/);
  assert.equal(runImprovementWave([], fixture.policy).terminated, true);
});

it("cannot promote missing evidence or accept malformed delivery lists", () => {
  const original = fixture.candidates[0];
  const hole = new Array<string>(1);
  for (const patch of [{ evidenceIds: hole }, { authority: { ...original.authority, evidenceIds: hole } },
    { acceptanceCriteria: hole }, { affectedPaths: hole }, { conflictsWith: {} }, { packages: "pkg" }]) {
    const candidate = Object.assign(structuredClone(original), patch);
    assert.throws(() => evaluateImprovementPhase({ ...fixture, candidates: [candidate] }), /candidate list/);
  }
});

it("rejects coercible run bindings and impossible refresh overrides", () => {
  for (const field of ["sourceRevision", "runStateDigest"] as const) {
    assert.throws(() => evaluateImprovementPhase({ ...fixture, [field]: [fixture[field]] }), /exact/);
  }
  const [first, second] = convergenceFixture.stableNoWinnerRounds;
  const one = recordImprovementConvergenceRound(createImprovementConvergenceState(evaluateImprovementPhase(fixture)), first);
  for (const override of convergenceFixture.invalidRefreshOverrides)
    assert.throws(() => recordImprovementConvergenceRound(one, { ...second, ...override }), /timestamp|duplicate|winner/);
  for (const key of ["candidateIds", "winnerIds", "evidenceIds", "coverageIds"])
    assert.throws(() => recordImprovementConvergenceRound(one, { ...second, [key]: new Array(1) }), /invalid/);
  assert.equal(recordImprovementConvergenceRound(one, second).status, "converged");
});

it("isolates phase and convergence files from stale links and cleans up failed replacements", t => {
  const root = mkdtempSync(join(tmpdir(), "private-review-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const phase = evaluateImprovementPhase(fixture);
  const convergence = createImprovementConvergenceState(phase);
  const target = join(root, "unrelated");
  writeFileSync(target, "untouched");
  for (const save of [(path: string) => saveImprovementPhase(path, phase),
    (path: string) => saveImprovementConvergenceState(path, convergence)]) {
    const dir = mkdtempSync(join(root, "state-"));
    const file = join(dir, "saved");
    const stale = file + "." + process.pid + ".tmp";
    symlinkSync(target, stale);
    save(file);
    assert.equal(readFileSync(target, "utf8"), "untouched");
    assert.ok(lstatSync(stale).isSymbolicLink());
    assert.equal(lstatSync(file).mode & 0o777, 0o600);
    const before = readdirSync(root);
    assert.throws(() => save(dir));
    assert.deepEqual(readdirSync(root), before);
  }
});

it("rejects a missing ranked row even when an empty array has the same legacy encoding", () => {
  const state = evaluateImprovementPhase({ ...fixture, candidates: [] });
  const altered = { ...state, rankedCandidates: new Array(1) };
  assert.throws(() => acceptedImprovementRequirements(altered), /sparse|digest/);
});

it("rejects the null Git revision before ranking improvements", () => {
  assert.throws(() => evaluateImprovementPhase({ ...fixture, sourceRevision: "0".repeat(40) }), /revision/i);
});

it("rejects the null Git revision in rounds and reopenings while allowing leading zeroes", () => {
  const zero = "0".repeat(40);
  const sourceRevision = zero.slice(1) + "1";
  const initial = createImprovementConvergenceState(evaluateImprovementPhase({ ...fixture, sourceRevision }));
  const [first, second] = convergenceFixture.stableNoWinnerRounds;
  assert.throws(() => recordImprovementConvergenceRound(initial, { ...first, sourceRevision: zero }), /revision/i);
  const one = recordImprovementConvergenceRound(initial, { ...first, sourceRevision });
  const done = recordImprovementConvergenceRound(one, { ...second, sourceRevision });
  assert.equal(done.status, "converged");
  assert.throws(() => reopenImprovementConvergence(done, {
    ...second, sourceRevision: zero, refreshedAt: "2026-11-27T00:00:00Z",
  }), /revision/i);
  verifyImprovementConvergenceState(done);
});

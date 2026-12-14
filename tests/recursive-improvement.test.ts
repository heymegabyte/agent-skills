import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { runBoundedImprovementRounds, runImprovementWave, type ImprovementCandidate } from "../bin/recursive-improvement.ts";

const strong: ImprovementCandidate = { title: "Add correlated incident evidence", evidence: .95, expectedValue: .9, novelty: .8, reversibility: .9, verifiability: .95, cost: .2, risk: .1 };
const policy = { confidenceFloor: .7, valueFloor: .6, maxCost: .7, maxWip: 2 };
describe("recursive improvement", () => {
  it("rejects repetitive, speculative, untestable and budget-threatening candidates", () => {
    const wave = runImprovementWave([
      strong,
      { ...strong, title: "Repetitive", novelty: .1 },
      { ...strong, title: "Untestable", verifiability: .1 },
      { ...strong, title: "Expensive", cost: .95 },
      { ...strong, title: "Speculative", evidence: .1, expectedValue: .2 },
    ], policy);
    assert.deepEqual(wave.accepted.map((item) => item.title), [strong.title]);
    assert.equal(wave.ledger.filter((item) => item.disposition === "rejected-with-evidence").length, 4);
  });
  it("requires two subsequent no-winner waves after a winning wave", () => {
    const result = runBoundedImprovementRounds([strong], () => [{ ...strong, title: "Weak follow-up", evidence: .1, expectedValue: .1, novelty: .1 }], policy);
    assert.equal(result.terminated, true);
    assert.equal(result.reason, "two-refreshed-no-winner-rounds");
    assert.equal(result.rounds, 3);
  });
});

it("rejects undefined scoring and invalid limits before selection", () => {
  for (const bad of [
    { weights: { evidence: 0, expectedValue: 0, novelty: 0, reversibility: 0, verifiability: 0 } },
    { weights: { novelty: -1 } }, { maxWip: -1 }, { maxWip: 1.5 }, { confidenceFloor: NaN },
  ]) assert.throws(() => runImprovementWave([strong], { ...policy, ...bad }));
  for (const bad of [{ risk: -1 }, { evidence: Infinity }, { cost: NaN }, { title: "  " }])
    assert.throws(() => runImprovementWave([{ ...strong, ...bad }], policy));
});

it("reserves capacity for distinct winners and explains every rejection", () => {
  const wave = runImprovementWave([
    { ...strong, risk: .2 }, strong, { ...strong, verifiability: 0 },
    { ...strong, title: "日本語" }, { ...strong, title: "中文" },
  ], policy);
  assert.deepEqual(wave.accepted.map(x => x.title), [strong.title, "日本語"]);
  assert.deepEqual(wave.ledger.map(x => x.accepted), [false, true, false, true, false]);
  assert.equal(wave.ledger.filter(x => x.disposition === "completed").length, 2);
  assert.ok(wave.ledger[0].reasons.includes("duplicate-or-repetitive"));
  assert.ok(wave.ledger[4].reasons.includes("wip-cap"));
  assert.equal(runImprovementWave([{ ...strong, title: "中文" }, { ...strong, title: "日本語" }], policy).accepted.length, 2);
});

it("does not request evidence beyond the budget", () => {
  const stop = () => { throw new Error("unexpected refresh"); };
  assert.equal(runBoundedImprovementRounds([strong], stop, policy, 1).rounds, 1);
  assert.throws(() => runBoundedImprovementRounds([], stop, policy, Infinity), /maxRounds/);
});

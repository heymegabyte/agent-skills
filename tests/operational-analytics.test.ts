import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { analyticsDoctor, evaluateSloIncident, inspectAnalyticsConfiguration } from "../bin/operational-analytics.ts";

describe("operational analytics integration", () => {
  it("reports absent credentials as UNVERIFIED without placeholders", () => {
    const report = analyticsDoctor({});
    assert.equal(report.status, "UNVERIFIED");
    assert.equal(JSON.stringify(report).includes("changeme"), false);
    assert.equal(report.checks.every((check) => check.status === "UNVERIFIED"), true);
  });

  it("discovers approved configuration without returning secret values", () => {
    const configs = inspectAnalyticsConfiguration({ SENTRY_DSN: "secret-dsn" });
    assert.equal(configs.find((item) => item.destination === "sentry")?.configured, true);
    assert.equal(JSON.stringify(configs).includes("secret-dsn"), false);
  });

  it("opens one incident and updates rather than duplicates subsequent repair work", () => {
    const policy = { sloId: "queue-latency", target: 0.99, fastBurnThreshold: 14, slowBurnThreshold: 6 };
    const observations = [{ good: 70, total: 100, window: "fast" as const }];
    const first = evaluateSloIncident(policy, observations);
    assert.equal(first.paperclipAction, "create");
    const repeated = evaluateSloIncident(policy, observations, new Set([first.incidentKey!]));
    assert.equal(repeated.paperclipAction, "update");
    assert.equal(repeated.incidentKey, first.incidentKey);
  });
});

describe("operational evidence boundaries", () => {
  const policy = { sloId: "latency", target: 0.99, fastBurnThreshold: 14, slowBurnThreshold: 6 };
  const fast = { good: 86, total: 100, window: "fast" as const };

  it("matches the local Langfuse sender and preserves PostHog aliases", () => {
    for (const [pub, secret, expected] of [["sample", "", false], [" ", "sample", false], ["sample", "sample", true]] as const) {
      const report = analyticsDoctor({ LANGFUSE_PUBLIC_KEY: pub, LANGFUSE_SECRET_KEY: secret });
      assert.equal(report.checks.find(row => row.id === "analytics.langfuse.configuration")?.configured, expected);
      assert.ok(!JSON.stringify(report).includes('"sample"'));
    }
    for (const key of ["POSTHOG_PROJECT_API_KEY", "POSTHOG_KEY"]) {
      assert.equal(inspectAnalyticsConfiguration({ [key]: "fixture" }).find(row => row.destination === "posthog")?.configured, true);
    }
  });

  it("withholds action for invalid policies, incomplete evidence and impossible counts", () => {
    for (const overrides of [{ sloId: " " }, { target: 1 }, { target: 0 }, { target: NaN },
      { fastBurnThreshold: -1 }, { slowBurnThreshold: Infinity }]) {
      assert.deepEqual(evaluateSloIncident({ ...policy, ...overrides }, [fast]), { status: "unverified" });
    }
    assert.deepEqual(evaluateSloIncident(policy, []), { status: "unverified" });
    for (const overrides of [{ total: 0 }, { total: -1 }, { good: -1 }, { good: 101 }, { total: 1e20 },
      { good: 0.5 }, { good: NaN }, { window: "other" as "fast" }]) {
      assert.deepEqual(evaluateSloIncident(policy, [{ ...fast, good: 0 }, { ...fast, ...overrides }]), { status: "unverified" });
    }
  });

  it("includes exact decimal thresholds and preserves the closest healthy count", () => {
    assert.equal(evaluateSloIncident(policy, [fast]).status, "open");
    assert.equal(evaluateSloIncident(policy, [{ ...fast, good: 87 }]).status, "healthy");
    const slow = { ...fast, window: "slow" as const, good: 94 };
    assert.equal(evaluateSloIncident(policy, [slow]).status, "open");
    assert.equal(evaluateSloIncident(policy, [{ ...slow, good: 95 }]).status, "healthy");
    const precise = { ...policy, target: 0.9999999, fastBurnThreshold: 1e-7 };
    const total = 1_000_000_000_000_000;
    assert.equal(evaluateSloIncident(precise, [{ ...fast, total, good: total - 10 }]).status, "open");
    assert.equal(evaluateSloIncident(precise, [{ ...fast, total, good: total - 9 }]).status, "healthy");
  });
});

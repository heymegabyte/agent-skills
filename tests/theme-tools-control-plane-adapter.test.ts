import assert from "node:assert/strict";
import test from "node:test";
import { projectDoctorResultToThemeTools, THEME_TOOLS_CONTROL_PLANE_OWNER } from "../bin/theme-tools-control-plane-adapter.ts";

test("control plane consumes canonical theme.tools through a thin versioned projection", () => {
  const id = "sha256:" + "a".repeat(64);
  assert.equal(THEME_TOOLS_CONTROL_PLANE_OWNER, "@theme.tools/agent-ui/control-plane-primitives");
  assert.deepEqual(projectDoctorResultToThemeTools({ status: "UNVERIFIED", integrityDigest: id, generatedAt: "2026-11-23T00:00:00Z" }), {
    schemaVersion: "1.0.0", correlationId: id, observedAt: "2026-11-23T00:00:00Z", state: "unverified", data: { outcome: "UNVERIFIED", digest: id },
  });
});

test("malformed health evidence cannot acquire a valid state by coercion", () => {
  const summary = { status: "PASS", generatedAt: "2026-11-22T10:00:00Z", integrityDigest: "sha256:" + "a".repeat(64) } as const;
  for (const invalid of [
    { status: ["PASS"] }, { status: "toString" }, { status: "__proto__" }, { status: "unknown" },
    { integrityDigest: "" }, { integrityDigest: "sha256:short" },
    { generatedAt: "2026-02-30T00:00:00Z" }, { generatedAt: "2026-11-22" },
  ]) {
    assert.throws(() => projectDoctorResultToThemeTools({ ...summary, ...invalid } as unknown as typeof summary));
  }
});

test("estate doctor reports preserve all five outcomes and detect changed evidence", async () => {
  const { runEstateDoctor } = await import("../bin/control-plane-doctor.ts");
  const now = "2026-11-22T10:00:00Z";
  const states = { PASS: "healthy", FAIL: "failed", SKIP: "unverified", BLOCKED: "degraded", UNVERIFIED: "unverified" } as const;
  for (const status of Object.keys(states) as (keyof typeof states)[]) {
    const report = await runEstateDoctor({ fixture: () => ({ id: "fixture", summary: "checked", observedAt: now, status }) }, now);
    assert.equal(projectDoctorResultToThemeTools(report).state, states[status]);
    report.results[0].summary = "changed";
    assert.throws(() => projectDoctorResultToThemeTools(report), /digest/);
  }
});

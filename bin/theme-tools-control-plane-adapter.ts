import { digest } from "./control-plane-contracts.ts";
import { isRecordedInstant } from "./validate-schema-instance.ts";
import type { AnalyticsHealth } from "./operational-analytics.ts";

/** Thin consumer projection; rendering remains owned by canonical theme.tools packages. */
export const THEME_TOOLS_CONTROL_PLANE_OWNER = "@theme.tools/agent-ui/control-plane-primitives" as const;

export interface ControlPlanePrimitiveProjection {
  readonly schemaVersion: "1.0.0";
  readonly correlationId: string;
  readonly observedAt: string;
  readonly state: "healthy" | "degraded" | "failed" | "unverified";
  readonly data: Readonly<Record<string, unknown>>;
}

const states = {
  PASS: "healthy", FAIL: "failed", BLOCKED: "degraded", SKIP: "unverified", UNVERIFIED: "unverified",
} as const satisfies Record<AnalyticsHealth, ControlPlanePrimitiveProjection["state"]>;

interface DoctorEvidence {
  readonly status: AnalyticsHealth;
  readonly integrityDigest: string;
  readonly generatedAt: string;
  readonly schemaVersion?: string;
  readonly results?: readonly unknown[];
}

export function projectDoctorResultToThemeTools(input: DoctorEvidence): ControlPlanePrimitiveProjection {
  const { status, generatedAt, integrityDigest, schemaVersion, results } = input;
  if (typeof status !== "string" || !Object.hasOwn(states, status)
    || typeof generatedAt !== "string" || !isRecordedInstant(generatedAt)
    || typeof integrityDigest !== "string" || !/^sha256:[a-f0-9]{64}$/.test(integrityDigest)) {
    throw new Error("Invalid doctor evidence");
  }
  if ("schemaVersion" in input || "results" in input) {
    if (schemaVersion !== "1.0.0" || !Array.isArray(results)
      || digest({ schemaVersion, generatedAt, status, results }) !== integrityDigest) {
      throw new Error("Invalid doctor report or digest");
    }
  }
  return {
    schemaVersion: "1.0.0", correlationId: integrityDigest, observedAt: generatedAt,
    state: states[status], data: { outcome: status, digest: integrityDigest },
  };
}

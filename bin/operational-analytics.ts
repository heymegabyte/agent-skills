import { createHash } from "node:crypto";

export const CANONICAL_ANALYTICS_OWNER = "@theme.tools/telemetry/operational-analytics-contract" as const;
export type AnalyticsHealth = "PASS" | "FAIL" | "BLOCKED" | "SKIP" | "UNVERIFIED";
export type AnalyticsDestination = "sentry" | "posthog" | "ga4" | "gtm" | "langfuse";

export interface AnalyticsDestinationConfiguration {
  readonly destination: AnalyticsDestination;
  readonly configured: boolean;
  readonly credentialSource?: string;
  readonly retentionDays: number;
  readonly sampleRate: number;
  readonly browser: boolean;
}

const CREDENTIAL_ENV: Readonly<Record<AnalyticsDestination, readonly string[]>> = {
  sentry: ["SENTRY_DSN"], posthog: ["POSTHOG_PROJECT_API_KEY", "POSTHOG_KEY"],
  ga4: ["GA_MEASUREMENT_ID"], gtm: ["GTM_CONTAINER_ID"], langfuse: ["LANGFUSE_PUBLIC_KEY", "LANGFUSE_SECRET_KEY"],
};

export function inspectAnalyticsConfiguration(env: NodeJS.ProcessEnv): readonly AnalyticsDestinationConfiguration[] {
  return (Object.keys(CREDENTIAL_ENV) as AnalyticsDestination[]).map((destination) => {
    const present = (key: string) => Boolean(env[key]?.trim());
    const keys = CREDENTIAL_ENV[destination];
    const configured = destination === "langfuse" ? keys.every(present) : keys.some(present);
    return {
      destination, configured,
      credentialSource: configured ? "environment-or-approved-secret-provider" : undefined,
      retentionDays: destination === "sentry" || destination === "langfuse" ? 30 : 90,
      sampleRate: destination === "sentry" ? 0.2 : 1,
      browser: destination === "posthog" || destination === "ga4" || destination === "gtm",
    };
  });
}

export function analyticsDoctor(env: NodeJS.ProcessEnv): Readonly<{ status: AnalyticsHealth; checks: readonly Readonly<Record<string, unknown>>[] }> {
  const configurations = inspectAnalyticsConfiguration(env);
  const checks = configurations.map((config) => ({
    id: `analytics.${config.destination}.configuration`,
    status: config.configured ? "PASS" : "UNVERIFIED",
    configured: config.configured,
    credentialSource: config.credentialSource ?? "absent",
    retentionDays: config.retentionDays,
    sampleRate: config.sampleRate,
    privacy: config.browser ? "consent-required" : "redaction-required",
  }));
  return { status: checks.every((check) => check.status === "PASS") ? "PASS" : "UNVERIFIED", checks };
}

export interface FleetSloPolicy {
  readonly sloId: string;
  readonly target: number;
  readonly fastBurnThreshold: number;
  readonly slowBurnThreshold: number;
}
export interface SloObservation { readonly good: number; readonly total: number; readonly window: "fast" | "slow" }
export interface IncidentDirective {
  readonly status: "unverified" | "healthy" | "open" | "update";
  readonly incidentKey?: string;
  readonly commander?: "control-plane-incident-commander";
  readonly paperclipAction?: "create" | "update";
}

// Treat policy numbers as the decimal settings operators see, including scientific notation.
function decimalRatio(value: number): readonly [bigint, bigint] {
  const [text = "", exponent = "0"] = String(value).split("e");
  const [whole = "", fraction = ""] = text.split(".");
  const scale = fraction.length - Number(exponent);
  const digits = BigInt(whole + fraction);
  return scale >= 0 ? [digits, 10n ** BigInt(scale)] : [digits * 10n ** BigInt(-scale), 1n];
}

function positive(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

export function evaluateSloIncident(
  policy: FleetSloPolicy,
  observations: readonly SloObservation[],
  existingIncidentKeys: ReadonlySet<string> = new Set(),
): IncidentDirective {
  const isList = Array.isArray(observations);
  if (typeof policy?.sloId !== "string" || !policy.sloId.trim() || !positive(policy.target) || policy.target >= 1 ||
      !positive(policy.fastBurnThreshold) || !positive(policy.slowBurnThreshold) ||
      !isList || !observations.length) return { status: "unverified" };

  const [target, scale] = decimalRatio(policy.target);
  const thresholds = { fast: decimalRatio(policy.fastBurnThreshold), slow: decimalRatio(policy.slowBurnThreshold) };
  let breached = false;
  for (const observation of observations) {
    if (!observation) return { status: "unverified" };
    const { total, good, window }: SloObservation = observation;
    if (!Number.isSafeInteger(total) || total <= 0 || !Number.isSafeInteger(good) || good < 0 || good > total ||
        (window !== "fast" && window !== "slow")) return { status: "unverified" };
    const [burn, denominator] = thresholds[window];
    // (total - good) / total >= (1 - target) * burn
    if (BigInt(total - good) * scale * denominator >= BigInt(total) * (scale - target) * burn) breached = true;
  }
  if (!breached) return { status: "healthy" };
  const incidentKey = `slo:${policy.sloId}:${createHash("sha256").update(policy.sloId).digest("hex").slice(0, 12)}`;
  return { status: existingIncidentKeys.has(incidentKey) ? "update" : "open", incidentKey, commander: "control-plane-incident-commander", paperclipAction: existingIncidentKeys.has(incidentKey) ? "update" : "create" };
}

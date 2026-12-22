export interface TailEventSummary {
  project: string;
  skill?: string;
  agent?: string;
  run_id?: string;
  phase?: string;
  trace_id?: string;
  model_route?: string;
  duration_ms?: number;
  cost?: number;
  result?: string;
  rollback_id?: string;
}

interface TailBindings {
  TELEMETRY: {
    writeDataPoint(point: { blobs: string[]; doubles: number[]; indexes: string[] }): void;
  };
}

// Analytics Engine accepts at most 250 writes per Worker invocation.
const maxPoints = 250;

export default {
  async tail(events: readonly unknown[], env: TailBindings): Promise<void> {
    let written = 0;
    for (const event of events) {
      const summary = extractApprovedSummary(event);
      if (!summary) continue;
      env.TELEMETRY.writeDataPoint({
        blobs: [
          summary.project,
          summary.skill ?? "",
          summary.agent ?? "",
          summary.run_id ?? "",
          summary.phase ?? "",
          summary.trace_id ?? "",
          summary.model_route ?? "",
          summary.result ?? "",
          summary.rollback_id ?? ""
        ],
        doubles: [summary.duration_ms ?? 0, summary.cost ?? 0],
        indexes: [summary.project]
      });
      if (++written === maxPoints) break;
    }
  }
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Producers must supply public identifiers only. A token can look like a label.
// ASCII keeps the project index within 96 bytes and all nine blobs below 16 KB.
function isLabel(value: unknown): value is string {
  return typeof value === "string" && /^[a-zA-Z0-9][a-zA-Z0-9._:/-]{0,95}$/.test(value);
}

function parseSummary(value: unknown): TailEventSummary | undefined {
  if (!isRecord(value) || !isLabel(value["project"])) return;
  const summary: TailEventSummary = { project: value["project"] };
  const labels = ["skill", "agent", "run_id", "phase", "trace_id", "model_route", "result", "rollback_id"] as const;
  for (const key of labels) {
    const label = value[key];
    if (label === undefined) continue;
    if (!isLabel(label)) return;
    summary[key] = label;
  }
  for (const key of ["duration_ms", "cost"] as const) {
    const metric = value[key];
    if (metric === undefined) continue;
    if (typeof metric !== "number" || !Number.isFinite(metric) || metric < 0) return;
    summary[key] = metric;
  }
  return summary;
}

function extractApprovedSummary(event: unknown): TailEventSummary | undefined {
  if (!isRecord(event) || !Array.isArray(event["logs"])) return;
  for (const log of event["logs"]) {
    if (!isRecord(log) || !Array.isArray(log["message"])) continue;
    const first: unknown = log["message"][0];
    if (!isRecord(first)) continue;
    const summary = parseSummary(first["agent_telemetry"]);
    if (summary) return summary;
  }
  return undefined;
}

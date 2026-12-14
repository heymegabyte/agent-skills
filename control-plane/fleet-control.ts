#!/usr/bin/env -S node --experimental-strip-types
/**
 * control-plane/fleet-control.ts
 *
 * Native TypeScript unified control-plane CLI for Paperclip (swarml.ink) +
 * OpenClaw (openclaw.swarml.ink) + Claw Router (cr) + agent-skills.
 * Replaces legacy Nov 12 Python helper scripts with zero-dependency Node 24 TypeScript.
 */

import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  buildCloudflareFreeTierSecurityManifest,
  CANONICAL_28_THEME_TOOLS_LIBRARIES,
  evaluateVoiceKitCreditRunway,
  generateCloudflareFirstPartyTelemetryWorkerSource,
  runTelemetryContractChecks,
} from "../bin/lib/sovereign-8-pillar-agent-telemetry.ts";

const cmd = process.argv[2] ?? "status";
const home = os.homedir();
const skillsRoot = fs.existsSync("/home/professormanhattan/ai/repos/agent-skills")
  ? "/home/professormanhattan/ai/repos/agent-skills"
  : path.join(home, ".agentskills");

if (cmd === "status" || cmd === "health") {
  const companyId = "72408921-0094-4ffb-b4f4-f24db9026191";
  const unavailable = { error: "Paperclip roster unavailable", delivery: "unverified" };
  try {
    const body = execFileSync("paperclipai", [
      "agent", "list", "-C", companyId, "--json",
    ], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 15_000, maxBuffer: 16 * 1024 * 1024 });
    const rows: unknown = JSON.parse(body);
    if (!Array.isArray(rows) || !rows.length) throw new Error();
    const ids = new Set<string>();
    const byStatus: Record<string, number> = Object.create(null);
    const states = new Set(["idle", "running", "active", "paused", "pending_approval", "error", "terminated"]);
    for (const row of rows as unknown[]) {
      if (!row || typeof row !== "object" || !("companyId" in row) || row.companyId !== companyId ||
          !("id" in row) || typeof row.id !== "string" ||
          !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(row.id) || ids.has(row.id) ||
          !("status" in row) || typeof row.status !== "string" || !states.has(row.status)) throw new Error();
      ids.add(row.id);
      byStatus[row.status] = (byStatus[row.status] ?? 0) + 1;
    }
    process.stdout.write(JSON.stringify({ companyId, registered: ids.size, byStatus, delivery: "unverified" }) + "\n");
  } catch {
    process.stderr.write(JSON.stringify(unavailable) + "\n");
    process.exitCode = 1;
  }
} else if (cmd === "wiki-sync") {
  const runner = path.join(skillsRoot, "mcp-servers", "paperclip-mcp-stdio-runner.mjs");
  const { syncWiki } = await import("./wiki-sync.ts");
  try {
    process.stdout.write(await syncWiki(runner, home));
  } catch {
    process.stderr.write("Wiki sync unverified. Inspect partial writes before retrying.\n");
    process.exitCode = 1;
  }
} else if (cmd === "converge") {
  const { runConvergenceCli } = await import("../bin/serene-convergence-loop.ts");
  process.exitCode = runConvergenceCli(process.argv.slice(3));
} else if (cmd === "sync") {
  const syncPath = path.resolve(import.meta.dirname, "..", "bin", "fleet-cr-sync.ts");
  const result = spawnSync(process.execPath, ["--experimental-strip-types", syncPath, ...process.argv.slice(3)], {
    stdio: "inherit",
  });
  process.exitCode = result.status ?? 1;
} else if (cmd === "telemetry-status") {
  const logsDir = path.join(home, ".agentskills", "logs");
  const lfSpool = path.join(logsDir, "langfuse-spool.jsonl");
  const pillarSpool = path.join(logsDir, "telemetry-8pillar-spool.jsonl");
  const { telemetryJournalStatus } = await import("./rtk-telemetry-journal.mjs");
  const countLines = (f: string) =>
    fs.existsSync(f) ? fs.readFileSync(f, "utf8").trim().split("\n").filter(Boolean).length : 0;
  process.stdout.write(
    JSON.stringify(
      {
        ok: true,
        pillars: 8,
        langfuseTimeoutMs: 2500,
        circuitBreakerStrikes: 3,
        langfuseSpooledTraces: countLines(lfSpool),
        eightPillarSpooledEvents: countLines(pillarSpool),
        telemetryJournal: telemetryJournalStatus(logsDir),
        themeToolsCanonicalPackages: 28,
        libraries: CANONICAL_28_THEME_TOOLS_LIBRARIES,
        contractChecks: runTelemetryContractChecks(),
      },
      null,
      2,
    ) + "\n",
  );
} else if (cmd === "telemetry-check" || cmd === "promptfoo-eval") {
  const report = runTelemetryContractChecks();
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  if (!report.passed) process.exit(1);
} else if (cmd === "cloudflare-telemetry-worker") {
  process.stdout.write(generateCloudflareFirstPartyTelemetryWorkerSource());
} else if (cmd === "cloudflare-harden") {
  const hardenerPath = path.join(skillsRoot, "bin", "cloudflare-free-tier-hardener.ts");
  const out = execFileSync(process.execPath, ["--experimental-strip-types", hardenerPath, ...process.argv.slice(3)], {
    encoding: "utf8",
  });
  process.stdout.write(out);
} else if (cmd === "voicekit-status") {
  process.stdout.write(
    JSON.stringify(
      {
        ok: true,
        voicekit: evaluateVoiceKitCreditRunway(),
        cloudflareFreeTier: buildCloudflareFreeTierSecurityManifest(),
      },
      null,
      2,
    ) + "\n",
  );
} else {
  process.stdout.write(
    JSON.stringify({
      usage:
        "fleet-control.ts <status|wiki-sync|converge|sync|telemetry-status|telemetry-check|promptfoo-eval|cloudflare-telemetry-worker|cloudflare-harden|voicekit-status>",
      skillsRoot,
    }) + "\n",
  );
}

#!/usr/bin/env -S node --experimental-strip-types
/**
 * @file estate-theme-tools-converge.ts
 * @description Install local theme manifests and report verified bindings.
 * Project registration, runtime integration and upstream merges are separate operations.
 */

import { existsSync, lstatSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { randomUUID } from "node:crypto";
import { buildThemeToolsJsonV2 } from "./fleet-55-repo-multi-axis-converger.ts";

export interface SharedModuleContribution {
  packageName: string;
  targetPathInThemeTools: string;
  sourceRepository: string;
  sourcePath: string;
  exportedSymbols: string[];
  description: string;
}

export interface ProjectThemeToolsBinding {
  project: string;
  consumerMode: "canonical-upstream" | "thin-shell";
  manifestPath: string;
  boundPackages: string[];
  blogIntegrated: boolean | null;
  blogIndexPresent: boolean;
  contributedModules: string[];
}

export interface EstateThemeToolsConvergenceReceipt {
  ok: boolean;
  generatedAt: string;
  reposRoot: string;
  themeToolsRoot: string;
  repositoriesConverged: number;
  failedRepositories: string[];
  proposedModules: readonly SharedModuleContribution[];
  snapshotFailed: boolean;
  paperclipProjectsConverged: number;
  canonicalLibrariesCount: number;
  sharedModulesMergedCount: number;
  sharedModulesMerged: SharedModuleContribution[];
  projects: ProjectThemeToolsBinding[];
}

export const CANONICAL_28_THEME_TOOLS_LIBRARIES = [
  // Tier 1 (5 Core Packages)
  "@theme.tools/themes",
  "@theme.tools/ui",
  "@theme.tools/blog",
  "@theme.tools/catalog",
  "@theme.tools/testing",
  // Tier 2 (15 CF-Native Absorbed SaaS Engines)
  "@theme.tools/workflows",
  "@theme.tools/integrations",
  "@theme.tools/social",
  "@theme.tools/scheduling",
  "@theme.tools/signing",
  "@theme.tools/forms",
  "@theme.tools/links",
  "@theme.tools/keys",
  "@theme.tools/notifications",
  "@theme.tools/crm",
  "@theme.tools/inbox",
  "@theme.tools/billing",
  "@theme.tools/status",
  "@theme.tools/kb",
  "@theme.tools/dataplane",
  // Tier 3 (8 Foundational Utilities)
  "@theme.tools/telemetry",
  "@theme.tools/auth",
  "@theme.tools/flags",
  "@theme.tools/agent-ui",
  "@theme.tools/seo-geo",
  "@theme.tools/media-video",
  "@theme.tools/crawl-research",
  "@theme.tools/i18n-a11y",
] as const;

export const SHARED_MODULE_CONTRIBUTIONS: readonly SharedModuleContribution[] = [
  {
    packageName: "@theme.tools/telemetry",
    targetPathInThemeTools: "packages/telemetry/src/swarmlink-langfuse-circuit-breaker.ts",
    sourceRepository: "swarml.ink",
    sourcePath: "scripts/lib/langfuse-telemetry.ts",
    exportedSymbols: [
      "LangfuseTelemetryClient",
      "LANGFUSE_DEFAULT_TIMEOUT_MS",
      "LANGFUSE_DEFAULT_FAILURE_THRESHOLD",
      "LANGFUSE_DEFAULT_COOLDOWN_MS",
      "LangfuseTelemetryConfiguration",
      "LangfuseTraceRecord",
      "LangfuseDeliveryReceipt",
      "CircuitBreakerTelemetryState",
    ],
    description: "2500ms bounded fail-open Langfuse OTLP/REST circuit breaker with 3-strike cooldown and local JSONL spool.",
  },
  {
    packageName: "@theme.tools/workflows",
    targetPathInThemeTools: "packages/workflows/src/paperclip-watchdog-governance.ts",
    sourceRepository: "swarml.ink",
    sourcePath: "scripts/paperclip-watchdog.ts",
    exportedSymbols: [
      "PaperclipWatchdogSpec",
      "buildPaperclipWatchdogSpec",
    ],
    description: "Paperclip autonomous company trunk-based shared_workspace execution policy, stage-0/1/2 review/approval DAG, and PostgreSQL self-healing watchdog contract.",
  },
  {
    packageName: "@theme.tools/media-video",
    targetPathInThemeTools: "packages/media-video/src/zero-cost-video-credit-planner.ts",
    sourceRepository: "swarml.ink",
    sourcePath: "scripts/video-credit-planner.ts",
    exportedSymbols: [
      "VideoCreditExecutionPlan",
      "VideoCreditPathwayOption",
      "DEFAULT_VIDEO_CREDIT_PATHWAYS",
      "buildZeroCostVideoCreditExecutionPlan",
    ],
    description: "Promotional-wallet-aware zero-out-of-pocket AI video & Deepgram Aura-2 / ElevenLabs / E2B execution planner.",
  },
  {
    packageName: "@theme.tools/agent-ui",
    targetPathInThemeTools: "packages/agent-ui/src/fleet-observatory-interaction-tokens.ts",
    sourceRepository: "swarml.ink",
    sourcePath: "packages/fleet-usage-observatory/src/ui/styles.ts",
    exportedSymbols: [
      "CANONICAL_INTERACTION_STATES",
      "CanonicalInteractionState",
      "OklchStateTokenSpec",
      "SWARMLINK_OKLCH_INTERACTION_STATE_MAP",
    ],
    description: "16 canonical Principal-Architect OKLCH interaction state tokens with 0.333s transitions on #060610 / #00E5FF.",
  },
  {
    packageName: "@theme.tools/dataplane",
    targetPathInThemeTools: "packages/dataplane/src/cloudflare-sandbox-bridge-contract.ts",
    sourceRepository: "swarml.ink",
    sourcePath: "cloudflare-sandbox-bridge/src/sandboxes.ts",
    exportedSymbols: [
      "SandboxDriverKind",
      "SandboxLeaseContract",
      "SandboxExecRequest",
      "SandboxExecReceipt",
      "normalizeSandboxExecTimeoutMs",
    ],
    description: "Cloudflare Sandbox Bridge multi-driver lease and bounded command execution contract (E2B, Daytona, Local Docker, Workerd).",
  },
];

function resolveReposRoot(): string {
  const candidates = [
    "/home/professormanhattan/ai/repos",
    "/Users/Apple/emdash/repositories",
  ];
  for (const c of candidates) {
    if (existsSync(c)) return c;
  }
  return candidates[0];
}

function inferProjectThemeToolsPackages(repoName: string): string[] {
  const base: string[] = [
    "@theme.tools/themes",
    "@theme.tools/ui",
    "@theme.tools/blog",
    "@theme.tools/telemetry",
    "@theme.tools/seo-geo",
    "@theme.tools/i18n-a11y",
    "@theme.tools/testing",
  ];
  const lower = repoName.toLowerCase();
  if (lower.includes("swarml") || lower.includes("agent") || lower.includes("openclaw") || lower.includes("claude")) {
    base.push("@theme.tools/agent-ui", "@theme.tools/workflows", "@theme.tools/dataplane", "@theme.tools/keys");
  }
  if (lower.includes("seo") || lower.includes("crawl") || lower.includes("domains") || lower.includes("registrar")) {
    base.push("@theme.tools/crawl-research", "@theme.tools/links", "@theme.tools/catalog");
  }
  if (lower.includes("inbox") || lower.includes("mail") || lower.includes("chat")) {
    base.push("@theme.tools/inbox", "@theme.tools/notifications", "@theme.tools/crm");
  }
  if (lower.includes("pay") || lower.includes("bill") || lower.includes("price") || lower.includes("store") || lower.includes("shop")) {
    base.push("@theme.tools/billing", "@theme.tools/forms", "@theme.tools/signing");
  }
  if (lower.includes("video") || lower.includes("media") || lower.includes("radio") || lower.includes("sound") || lower.includes("photo") || lower.includes("design")) {
    base.push("@theme.tools/media-video", "@theme.tools/social");
  }
  if (lower.includes("doc") || lower.includes("wiki") || lower.includes("kb") || lower.includes("guide") || lower.includes("learn") || lower.includes("install")) {
    base.push("@theme.tools/kb", "@theme.tools/catalog", "@theme.tools/status");
  }
  if (lower.includes("auth") || lower.includes("verify") || lower.includes("trust") || lower.includes("crypt") || lower.includes("guard")) {
    base.push("@theme.tools/auth", "@theme.tools/keys", "@theme.tools/signing");
  }
  if (lower === "theme.tools") {
    return [...CANONICAL_28_THEME_TOOLS_LIBRARIES];
  }
  return Array.from(new Set(base));
}

function readManifest(file: string, project: string): Record<string, unknown> | undefined {
  const stat = lstatSync(file, { throwIfNoEntry: false });
  if (!stat) return undefined;
  if (!stat.isFile()) throw new Error("Expected a regular manifest");
  const value = JSON.parse(readFileSync(file, "utf8"));
  if (value?.project !== project || ![1, 2].includes(value.schemaVersion)) throw new Error("Unknown manifest");
  return value;
}

function saveJson(file: string, value: unknown) {
  const temporary = file + "." + randomUUID();
  try {
    writeFileSync(temporary, JSON.stringify(value, null, 2) + "\n", { flag: "wx" });
    renameSync(temporary, file);
  } finally {
    rmSync(temporary, { force: true });
  }
}

function packages(value: unknown): string[] {
  if (!Array.isArray(value) || !value.every(item => typeof item === "string" && item.trim())) {
    throw new Error("Invalid package list");
  }
  return value;
}

function bindProject(repoPath: string, project: string): ProjectThemeToolsBinding {
  const file = join(repoPath, "theme.tools.json");
  const prior = readManifest(file, project);
  const consumerMode = project === "theme.tools" ? "canonical-upstream" : "thin-shell";
  if (prior?.schemaVersion !== 2) {
    const defaults = JSON.parse(buildThemeToolsJsonV2(project));
    const custom = prior?.boundPackages === undefined ? [] : packages(prior.boundPackages);
    const boundPackages = [...new Set([...defaults.boundPackages, ...inferProjectThemeToolsPackages(project), ...custom])];
    saveJson(file, {
      ...defaults, ...prior, schemaVersion: 2, consumerMode, boundPackages,
      runtimeAdapterPath: defaults.runtimeAdapterPath,
      contributedSharedModules: prior?.contributedSharedModules ?? [],
    });
  }
  const actual = readManifest(file, project);
  if (actual?.schemaVersion !== 2 || actual.runtimeAdapterPath !== "src/theme-tools-thin-shell.ts" ||
      actual.consumerMode !== consumerMode) throw new Error("Unexpected binding");
  const boundPackages = packages(actual.boundPackages);
  if (!boundPackages.includes("@theme.tools/ui")) throw new Error("Missing UI package");
  const index = join(repoPath, "content/posts/index.json");
  const blogIndexPresent = lstatSync(index, { throwIfNoEntry: false })?.isFile() ?? false;
  return {
    project, consumerMode, manifestPath: "theme.tools.json", boundPackages, blogIndexPresent,
    blogIntegrated: boundPackages.includes("@theme.tools/blog") && blogIndexPresent ? null : false,
    contributedModules: [],
  };
}

export function convergeEstateToThemeTools(reposRoot = resolveReposRoot()): EstateThemeToolsConvergenceReceipt {
  if (!reposRoot.trim()) throw new Error("Expected repository root");
  const names = readdirSync(reposRoot, { withFileTypes: true })
    .filter(d => d.isDirectory() && !d.name.startsWith("."))
    .map(d => d.name).sort();
  const projects: ProjectThemeToolsBinding[] = [];
  const failedRepositories: string[] = [];
  const proposedModules: SharedModuleContribution[] = [];
  for (const project of names) {
    const repoPath = join(reposRoot, project);
    try {
      const marker = lstatSync(join(repoPath, ".git"), { throwIfNoEntry: false });
      if (!marker?.isDirectory() && !marker?.isFile()) continue;
      projects.push(bindProject(repoPath, project));
      proposedModules.push(...SHARED_MODULE_CONTRIBUTIONS.filter(m => m.sourceRepository === project));
    } catch {
      failedRepositories.push(project);
    }
  }
  const receipt: EstateThemeToolsConvergenceReceipt = {
    ok: projects.length > 0 && failedRepositories.length === 0,
    generatedAt: new Date().toISOString(),
    reposRoot, themeToolsRoot: join(reposRoot, "theme.tools"),
    repositoriesConverged: projects.length, failedRepositories, proposedModules, snapshotFailed: false,
    paperclipProjectsConverged: 0,
    canonicalLibrariesCount: CANONICAL_28_THEME_TOOLS_LIBRARIES.length,
    sharedModulesMergedCount: 0, sharedModulesMerged: [], projects,
  };
  if (projects.some(p => p.project === "swarml.ink") || failedRepositories.includes("swarml.ink")) {
    const snapshots = join(reposRoot, "swarml.ink/snapshots");
    try {
      const directory = lstatSync(snapshots, { throwIfNoEntry: false });
      if (directory && !directory.isDirectory()) throw new Error("Expected snapshots directory");
      if (directory) saveJson(join(snapshots, "theme-tools-estate-convergence.json"), receipt);
    } catch {
      receipt.ok = false;
      receipt.snapshotFailed = true;
    }
  }
  return receipt;
}

if (import.meta.main) {
  const { values } = parseArgs({ options: { root: { type: "string" } } });
  const receipt = convergeEstateToThemeTools(values.root);
  console.log(JSON.stringify(receipt));
  if (!receipt.ok) process.exitCode = 1;
}

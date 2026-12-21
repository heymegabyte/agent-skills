#!/usr/bin/env -S node --experimental-strip-types
/**
 * Fleet 55-Repository Multi-Axis Converger (`bin/fleet-55-repo-multi-axis-converger.ts`)
 *
 * Bootstraps repository files and independently checks nine required artifacts. Optional edits are counted separately.
 *   1. `AGENTS.md` — DeepSeek-first parallel execution, `@theme.tools/*` 28-library thin-shell, VoiceKit planning,
 *      13-dimension Cloudflare Free-Tier hardening, and Sovereign 8-Pillar Telemetry contract.
 *   2. `CLAUDE.md` — Canonical Claude Code & OpenSpec Architect entrypoint.
 *   3. `openspec/project.md` — OpenSpec project specification, capability bindings & 16-state OKLCH convergence contract.
 *   4. `public/.well-known/security.txt` — RFC 9116 vulnerability disclosure policy.
 *   5. `public/llms.txt` — GEO / AI crawler discovery specification (`llmstxt.org`).
 *   6. `public/robots.txt` — Search & AI crawler directives for `/api/`, `/admin/`, `/webhook/`, `/mcp/`.
 *   7. Web Entrypoint (`index.html`) Enhancement — Chromium Speculation Rules API (`<script type="speculationrules">`),
 *      dark-first `#060610` `<meta name="theme-color">`, Google Consent Mode v2 default-deny (`gcs=G100`), and 8-pillar meta marker.
 *   8. Consumer documentation and additive VoiceKit settings
 *      across `bricklabor.com`, `projectsites.dev`, `mission.megabyte.space`, and `install.doctor`.
 */

import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { dirname, join } from "node:path";
import { isRecordedInstant } from "./validate-schema-instance.ts";

function defaultReposRoot(): string {
  const linux = "/home/professormanhattan/ai/repos";
  return existsSync(linux) ? linux : "/Users/Apple/emdash/repositories";
}

function projectDomain(repoName: string): string {
  const domain = repoName.includes(".") ? repoName : `${repoName}.megabyte.space`;
  if (domain.length > 253 || !domain.split(".").every(label =>
    /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))) {
    throw new Error("Expected a repository name suitable for a hostname");
  }
  return domain;
}

// Only fixed, repository-relative artifact paths are accepted. Worktrees must be quiescent.
function artifactPath(repoDir: string, relative: string, directory = false): string {
  const parts = relative.split("/");
  let path = repoDir;
  for (const [index, part] of parts.entries()) {
    if (!part || part === "." || part === "..") throw new Error("Invalid artifact path");
    path = join(path, part);
    const entry = lstatSync(path, { throwIfNoEntry: false });
    if (!entry) continue;
    const wantDirectory = directory || index < parts.length - 1;
    if (wantDirectory ? !entry.isDirectory() : !entry.isFile() || entry.nlink !== 1) {
      throw new Error(`Unsafe artifact location: ${relative}`);
    }
  }
  return path;
}

const localSpeechPolicy = "Verify VoiceKit capacity and spending approval before dispatch. Use local Piper for narration only after verifying its runtime, voice model, license and sample audio.";

function buildAgentsMd(repoName: string): string {
  const domain = projectDomain(repoName);
  return `# AGENTS.md — ${repoName}

This repository (\`${repoName}\` · \`https://${domain}\`) is part of the Sovereign 55-Repository Emdash & Paperclip (\`swarml.ink\`) Engineering Fleet.

## 1. Stack & \`@theme.tools/*\` Thin-Shell Architecture

- **Runtime & Edge**: Cloudflare Workers + Hono + D1/Neon + Drizzle ORM + Better Auth + Stripe + VoiceKit.
- **Frontend**: React 19 + Vite with \`@theme.tools/ui\` (\`ui.theme.tools\`) as the exclusive component system for sites, apps, dashboards, admin consoles, calendars, and portals. Use a dark-first \`#060610\` background & \`#00E5FF\` accent, \`0.333s\` OKLCH transitions across all 16 interaction states, APCA \`Lc >= 60\`.
- **Canonical Shared Libraries (\`@theme.tools/*\` 28 Default Packages)**: Extract all reusable UI components, calculators, workflows, auth, billing, CRM, media/video, SEO/GEO, and telemetry logic into \`heymegabyte/theme.tools\`. Keep this repository a clean thin-shell composition layer.

## 2. Parallel Execution & OpenSpec Governance

- **Frontier Architect Only for OpenSpec (\`claude-1/2/3\` / \`codex\` / \`gemini\` — NEVER \`opencode\`)**: Author and update \`openspec/project.md\` and \`openspec/changes/<change-id>/\` before material behavior, UI, or schema changes.
- **Parallel dispatch**: Dispatch independent OpenSpec changes concurrently at intake and whenever a dependency clears if doing so reduces time to verified delivery. Scale the worker count to ready work, isolation, and approved capacity. Assign disjoint ownership and acceptance checks, then verify the integrated results.
- **DeepSeek-first routing**: Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek via LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude when specialist capability or independent review materially improves the result. Record concrete reasons for premium routing or limited dispatch.
- **Policy source**: Load \`~/.agentskills/policies/operational-prompt-hydration.md\` for the canonical operating policy.

## 3. VoiceKit delivery requirements

- Use **VoiceKit** (\`voicekit-mcp\`, \`@theme.tools/media-video\` \`buildVoiceKitTtsRequest\` / \`buildVoiceKitPodcastStudioRequest\`, \`VOICEKIT_API_KEY\`, \`VOICEKIT_AGENT_ID\`) for all real-time voice agents, two-host podcast conversations (\`voicekit-sage\` + \`voicekit-river\`), and TTS narration. ${localSpeechPolicy} Never introduce new ElevenLabs dependencies.

## 4. Cloudflare 13-Dimension Free-Tier Edge Security & Sovereign 8-Pillar Telemetry

- **Edge Security**: Verify available plan limits and actual settings before claiming protection. Target 5 WAF Custom Rules, 1 Auth Rate Limit Rule, 4 Edge Security Headers, 2 Edge Cache Rules, Zstd+Brotli+Gzip Compression Rule, API-Safe Email-Obfuscation-Bypass Config Rule, Smart Tiered Cache, Bot Fight Mode + AI Scraper Block, Leaked Credential Checks, Page Shield, DNSSEC, RFC-3986 URL Normalization (\`scope: "both"\`), and 25 Zone Settings (including 1-year HSTS Preload, Post-Quantum ML-KEM \`pq_keyex\`, ECH, and Speed Brain).
- **8-Pillar Telemetry**: PostHog 4-Event AI Tree, Sentry Envelope v7, GA4 Measurement Protocol, GTM Consent Mode v2 default-deny (\`gcs=G100\`), Langfuse Cloud v4 OTLP (\`2500ms\` \`AbortSignal.timeout(2500)\` fail-open + 3-strike circuit breaker), Cloudflare First-Party RUM Proxy, W3C \`traceparent\`, and Promptfoo 25/25 Synthetic Evals.
`;
}

function buildClaudeMd(repoName: string): string {
  return `# CLAUDE.md — ${repoName}

Load [AGENTS.md](./AGENTS.md) and [openspec/project.md](./openspec/project.md) for repository architecture, stack defaults, and verification gates.
Load \`~/.agentskills/CONVENTIONS.md\` and \`~/.agentskills/_router.md\` for Emdash skill routing across all 28 \`@theme.tools/*\` packages.
`;
}

function buildOpenSpecProjectMd(repoName: string): string {
  const domain = projectDomain(repoName);
  return `# OpenSpec Project Specification — ${repoName}

## 1. Overview & Domain

- **Repository**: \`heymegabyte/${repoName}\`
- **Primary Domain**: \`https://${domain}\`
- **Control Plane**: Paperclip (\`https://swarml.ink\`) + OpenClaw (\`https://openclaw.swarml.ink\`)

## 2. Canonical \`@theme.tools/*\` Capability Bindings

- **Tier 1 (Core UI & Content)**: \`@theme.tools/themes\`, \`@theme.tools/ui\`, \`@theme.tools/blog\`, \`@theme.tools/catalog\`, \`@theme.tools/testing\`
- **Tier 2 (CF-Native SaaS Engines)**: \`@theme.tools/workflows\`, \`@theme.tools/integrations\`, \`@theme.tools/forms\`, \`@theme.tools/crm\`, \`@theme.tools/billing\`, \`@theme.tools/status\`, \`@theme.tools/kb\`
- **Tier 3 (Foundational Utilities)**: \`@theme.tools/telemetry\`, \`@theme.tools/auth\`, \`@theme.tools/flags\`, \`@theme.tools/agent-ui\`, \`@theme.tools/seo-geo\`, \`@theme.tools/media-video\` (VoiceKit), \`@theme.tools/crawl-research\`, \`@theme.tools/i18n-a11y\`

## 3. Verification & Multi-Axis Convergence Gates

- **TypeScript Strict**: Zero \`any\`, Zod validation on all external inputs, RFC 9457 \`application/problem+json\` error responses with W3C \`traceparent\`.
- **UI & Accessibility**: 6 Playwright breakpoints (\`320px\`, \`375px\`, \`768px\`, \`1024px\`, \`1280px\`, \`1536px\`), dark-first \`#060610\` palette, APCA contrast \`Lc >= 60\`, \`CLS = 0\`, \`INP <= 200ms\`.
- **Telemetry**: Langfuse \`2500ms\` fail-open timeout (\`AbortSignal.timeout(2500)\`), GTM Consent Mode v2 default-deny (\`gcs=G100\`), and zero leaked credentials/PII.
`;
}

function buildSecurityTxt(repoName: string): string {
  const domain = projectDomain(repoName);
  return `Contact: mailto:security@megabyte.space
Contact: https://swarml.ink/security
Expires: ${new Date(Date.now() + 180 * 86400000).toISOString()}
Preferred-Languages: en
Canonical: https://${domain}/.well-known/security.txt
Policy: https://megabyte.space/security-policy
`;
}

function buildLlmsTxt(repoName: string): string {
  const domain = projectDomain(repoName);
  return `# ${repoName} (${domain})

> Sovereign Cloudflare-native web property & application powered by the 28 canonical \`@theme.tools/*\` libraries, Paperclip (\`swarml.ink\`), OpenClaw (\`openclaw.swarml.ink\`), and VoiceKit.

## Architecture & Capabilities

- **Edge Runtime**: Cloudflare Workers + Hono + D1/Neon + R2 + Queues + AI Gateway.
- **Voice & Media**: VoiceKit speech and voice agents + HyperFrames 4K video pipeline. ${localSpeechPolicy}
- **Observability**: Sovereign 8-Pillar Telemetry (\`@theme.tools/telemetry\`, W3C \`traceparent\`, GTM Consent Mode v2, Langfuse v4 \`2500ms\` fail-open, PostHog, Sentry Envelope v7).
- **Security**: RFC 9116 \`/.well-known/security.txt\`, 13-dimension Cloudflare Free-Tier Edge Hardening (5 WAF rules, Rate Limiting, 4 Security Headers, Cache Rules, Zstd Compression, HSTS Preload, Post-Quantum ML-KEM, Page Shield, DNSSEC, URL Normalization \`scope=both\`).

## Key Endpoints & Resources

- [Homepage](https://${domain}/)
- [Security Policy](https://${domain}/.well-known/security.txt)
- [Robots Policy](https://${domain}/robots.txt)
`;
}

function buildRobotsTxt(repoName: string): string {
  const domain = projectDomain(repoName);
  return `User-agent: *
Allow: /
Disallow: /api/
Disallow: /admin/
Disallow: /webhook/
Disallow: /mcp/

Sitemap: https://${domain}/sitemap.xml
# GEO / LLM Discovery: https://${domain}/llms.txt
`;
}

type RepoArchetype =
  | "saas-shortener-link-engine"
  | "control-plane-and-observability"
  | "media-cinema-and-directory"
  | "commercial-field-service-and-client-sites"
  | "workstation-and-developer-platform";

function classifyRepoArchetype(repoName: string): RepoArchetype {
  const clean = repoName.trim().toLowerCase();
  if (clean.endsWith(".ink") && clean !== "swarml.ink") {
    return "saas-shortener-link-engine";
  }
  if (
    clean === "swarml.ink" ||
    (clean.endsWith(".megabyte.space") && !["mission.megabyte.space", "michael.megabyte.space"].includes(clean))
  ) {
    return "control-plane-and-observability";
  }
  if (
    [
      "bz.rocks",
      "indie-music-toolkit",
      "musicblobs.com",
      "thebestsites.com",
      "videoblobs.com",
      "pdf.kitchen",
      "open-seo",
    ].includes(clean)
  ) {
    return "media-cinema-and-directory";
  }
  if (
    [
      "agent-skills",
      "browse.computer",
      "browse.tools",
      "cloudflare-os",
      "coolify-host-config",
      "desktop.management",
      "desktop.tools",
      "homebrew-tap",
      "install.doctor",
      "runner-ops",
      "semantic-release-python",
      "theme.tools",
    ].includes(clean)
  ) {
    return "workstation-and-developer-platform";
  }
  return "commercial-field-service-and-client-sites";
}

export function buildThemeToolsJsonV2(repoName: string): string {
  const archetype = classifyRepoArchetype(repoName);
  const primaryDomain = projectDomain(repoName);
  const tier1 = [
    "@theme.tools/themes",
    "@theme.tools/ui",
    "@theme.tools/blog",
    "@theme.tools/catalog",
    "@theme.tools/testing",
  ];
  const tier3 = [
    "@theme.tools/telemetry",
    "@theme.tools/auth",
    "@theme.tools/flags",
    "@theme.tools/agent-ui",
    "@theme.tools/seo-geo",
    "@theme.tools/media-video",
    "@theme.tools/crawl-research",
    "@theme.tools/i18n-a11y",
  ];
  const tier2All = [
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
  ];
  let boundPackages = [...tier1, ...tier2All, ...tier3];
  if (archetype === "saas-shortener-link-engine") {
    boundPackages = [
      ...tier1,
      ...tier3,
      "@theme.tools/links",
      "@theme.tools/keys",
      "@theme.tools/billing",
      "@theme.tools/workflows",
      "@theme.tools/integrations",
      "@theme.tools/notifications",
      "@theme.tools/status",
      "@theme.tools/kb",
    ];
  } else if (archetype === "control-plane-and-observability") {
    boundPackages = [
      ...tier1,
      ...tier3,
      "@theme.tools/status",
      "@theme.tools/workflows",
      "@theme.tools/integrations",
      "@theme.tools/keys",
      "@theme.tools/notifications",
      "@theme.tools/kb",
      "@theme.tools/dataplane",
      "@theme.tools/billing",
    ];
  } else if (archetype === "media-cinema-and-directory") {
    boundPackages = [
      ...tier1,
      ...tier3,
      "@theme.tools/social",
      "@theme.tools/signing",
      "@theme.tools/forms",
      "@theme.tools/links",
      "@theme.tools/kb",
      "@theme.tools/status",
      "@theme.tools/billing",
    ];
  } else if (archetype === "workstation-and-developer-platform") {
    boundPackages = [
      ...tier1,
      ...tier3,
      "@theme.tools/keys",
      "@theme.tools/integrations",
      "@theme.tools/workflows",
      "@theme.tools/kb",
      "@theme.tools/status",
      "@theme.tools/dataplane",
    ];
  }

  const manifest = {
    schemaVersion: 2,
    project: repoName,
    primaryDomain,
    archetype,
    consumerMode: "thin-shell",
    canonicalUpstream: "https://github.com/heymegabyte/theme.tools",
    runtimeAdapterPath: "src/theme-tools-thin-shell.ts",
    themeTokens: {
      background: "#060610",
      accent: "#00E5FF",
      colorSpace: "oklch",
      transitionDuration: "0.333s",
      interactionStates: 16,
      minApcaContrastLc: 60,
    },
    boundPackages,
    screenAndSectionBindings: [
      {
        screenOrRoute: "/* (Global Header & Navigation)",
        canonicalSectionComponent: "UniversalMegaMenuNavbar + BrandLogoLockup",
        sourceLibrary: "@theme.tools/ui",
        interactionStates: 16,
        transitionDuration: "0.333s",
      },
      {
        screenOrRoute: "/ (Hero, Bento Feature Grid & Social Proof)",
        canonicalSectionComponent: "SpotlightBentoCard + PillCluster + BtfReveal",
        sourceLibrary: "@theme.tools/ui",
        interactionStates: 16,
        transitionDuration: "0.333s",
      },
      {
        screenOrRoute: "/blog & /blog/:slug (Editorial & Audio Narration)",
        canonicalSectionComponent: "Full 100-Component Blog Registry + VoiceKit AudioNarrationPlayer",
        sourceLibrary: "@theme.tools/blog",
        interactionStates: 16,
        transitionDuration: "0.333s",
      },
      {
        screenOrRoute: "/status & /api/health/* (Synthetic Probes & Uptime)",
        canonicalSectionComponent: "tt-status-badge + tt-uptime-timeline",
        sourceLibrary: "@theme.tools/status",
        interactionStates: 16,
        transitionDuration: "0.333s",
      },
    ],
    blogSystem: {
      package: "@theme.tools/blog",
      editor: "platejs/react",
      fullCatalogEnabled: true,
      componentCount: 100,
      postIndex: "content/posts/index.json",
      routes: ["/blog", "/blog/:slug", "/blog/:slug/edit", "/blog/api/:slug"],
    },
    voiceAndMediaEngine: {
      package: "@theme.tools/media-video",
      primaryProvider: "voicekit",
      creditsGrantUsd: 17000,
      balanceVerified: false,
      remainingUsd: null,
      fallbackChain: ["voicekit", "piper-local"],
      replacesDeprecated: "elevenlabs",
    },
    telemetry8Pillar: {
      package: "@theme.tools/telemetry",
      langfuseTimeoutMs: 2500,
      circuitBreakerStrikes: 3,
      gtmConsentModeV2Default: "G100",
      pillars: [
        "posthog",
        "sentry",
        "ga4",
        "gtm",
        "langfuse",
        "cloudflare-rum",
        "w3c-traceparent",
        "promptfoo",
      ],
    },
    cloudflareFreeTierEdge: {
      dimensionsEnforced: 13,
      wafCustomRules: 5,
      rateLimitRules: 1,
      securityHeaders: 4,
      cacheRules: 2,
      compressionAlgorithms: ["zstd", "brotli", "gzip"],
      configRules: 1,
      urlNormalizationScope: "both",
      zoneSettingsCount: 25,
    },
    contributedSharedModules: [
      "@theme.tools/sdk/streamlined-thin-shell-composer",
      "@theme.tools/media-video/zero-cost-video-credit-planner",
    ],
  };

  return JSON.stringify(manifest, null, 2) + "\n";
}

function buildThinShellRuntimeAdapterTs(repoName: string): string {
  const archetype = classifyRepoArchetype(repoName);
  const primaryDomain = projectDomain(repoName);
  return `// @file src/theme-tools-thin-shell.ts
// @description Streamlined @theme.tools v2 Thin-Shell Runtime Composition Adapter for ${repoName} (${primaryDomain})
// Generated by ~/.agentskills/bin/fleet-55-repo-multi-axis-converger.ts

export const THEME_TOOLS_THIN_SHELL_CONFIG = {
  schemaVersion: 2,
  project: ${JSON.stringify(repoName)},
  primaryDomain: ${JSON.stringify(primaryDomain)},
  archetype: ${JSON.stringify(archetype)},
  consumerMode: "thin-shell",
  canonicalUpstream: "https://github.com/heymegabyte/theme.tools",
  themeTokens: {
    background: "#060610",
    accent: "#00E5FF",
    colorSpace: "oklch",
    transitionDuration: "0.333s",
    interactionStates: 16,
    minApcaContrastLc: 60,
  },
  voicekitEngine: {
    package: "@theme.tools/media-video",
    primaryProvider: "voicekit",
    creditsGrantUsd: 17000,
    balanceVerified: false,
    remainingUsd: null,
    replacesDeprecated: "elevenlabs",
    fallbackChain: ["voicekit", "piper-local"],
  },
  telemetry8Pillar: {
    package: "@theme.tools/telemetry",
    langfuseTimeoutMs: 2500,
    circuitBreakerStrikes: 3,
    gtmConsentModeV2Default: "G100",
  },
  cloudflareFreeTierEdge: {
    dimensionsEnforced: 13,
    compressionAlgorithms: ["zstd", "brotli", "gzip"],
    urlNormalizationScope: "both",
  },
} as const;

export function buildStreamlinedPageContext(routePath = "/", incomingTraceparent?: string) {
  const randomId = (size: number) => {
    const bytes = crypto.getRandomValues(new Uint8Array(size));
    if (bytes.every(byte => byte === 0)) bytes[0] = 1;
    return Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  };
  const traceparent =
    incomingTraceparent && /^00-(?!0{32}-)[0-9a-f]{32}-(?!0{16}-)[0-9a-f]{16}-[0-9a-f]{2}$/.test(incomingTraceparent)
      ? incomingTraceparent
      : "00-" + randomId(16) + "-" + randomId(8) + "-01";
  return {
    ok: true,
    project: THEME_TOOLS_THIN_SHELL_CONFIG.project,
    routePath,
    traceparent,
    gtmConsentDefaultGcs: "G100",
    themeTokens: THEME_TOOLS_THIN_SHELL_CONFIG.themeTokens,
    voicekitCreditsUsd: THEME_TOOLS_THIN_SHELL_CONFIG.voicekitEngine.remainingUsd,
    langfuseTimeoutMs: THEME_TOOLS_THIN_SHELL_CONFIG.telemetry8Pillar.langfuseTimeoutMs,
  };
}

export function buildRfc9457ProblemDetails(status: number, title: string, detail: string, instance = "/") {
  return {
    type: \`https://httpstatuses.com/\${status}\`,
    title,
    status,
    detail,
    instance,
    timestamp: new Date().toISOString(),
  };
}
`;
}

function buildOpenSpecThemeToolsProposalMd(repoName: string): string {
  const archetype = classifyRepoArchetype(repoName);
  return `# OpenSpec Proposal — Streamline \`@theme.tools\` 28-Library Thin-Shell Adoption (\`${repoName}\`)

## 1. Intent & Scope

- **Project**: \`${repoName}\` (\`${archetype}\`)
- **Objective**: Ensure every screen, section, component, worker endpoint, audio/video pipeline, and observability hook delegates to the canonical **28 \`@theme.tools/*\` Libraries** via \`theme.tools.json\` (\`schemaVersion: 2\`) and \`src/theme-tools-thin-shell.ts\`.

## 2. Canonical Delegations

1. **Global Navigation & Marketing Sections (\`@theme.tools/ui\` & \`@theme.tools/themes\`)**:
   - \`UniversalMegaMenuNavbar\`, \`BrandLogoLockup\`, \`SpotlightBentoCard\`, \`PillCluster\`, \`BtfReveal\` with dark-first \`#060610\` / \`#00E5FF\` OKLCH tokens (\`0.333s\` transitions across all 16 interaction states, APCA \`Lc >= 60\`).
2. **Editorial & 100-Component Blog Catalog (\`@theme.tools/blog\`)**:
   - Full component registry (\`renderComponent\`, \`COMPONENT_TYPES\`, \`ALL_BLOG_CSS\`) and PlateJS editor at \`/blog/*\`.
3. **VoiceKit Voice & Media Pipeline (\`@theme.tools/media-video\` & \`@theme.tools/workflows\`)**:
   - \`buildVoiceKitTtsRequest()\`, \`buildVoiceKitPodcastStudioRequest()\`, and \`buildZeroCostVideoCreditExecutionPlan()\` replacing ElevenLabs everywhere. ${localSpeechPolicy}
4. **Sovereign 8-Pillar Telemetry (\`@theme.tools/telemetry\`) & 13-Dimension Cloudflare Free-Tier Edge**:
   - W3C \`traceparent\`, Langfuse v4 OTLP (\`2500ms\` fail-open + 3-strike circuit breaker), PostHog 4-Event AI Tree, Sentry Envelope v7, GA4, GTM Consent Mode v2 (\`gcs=G100\`), Chromium Speculation Rules API, and Zstandard (\`zstd\`) edge compression.
`;
}

function enhanceIndexHtmlFile(htmlPath: string): boolean {
  if (!existsSync(htmlPath)) return false;
  const raw = readFileSync(htmlPath, "utf8");
  let next = raw;

  if (next.includes("</head>")) {
    const injectBlocks: string[] = [];
    if (!next.includes('name="theme-color"')) {
      injectBlocks.push('  <meta name="theme-color" content="#060610" />');
    }
    if (!next.includes('name="color-scheme"')) {
      injectBlocks.push('  <meta name="color-scheme" content="dark light" />');
    }
    if (!next.includes('name="x-sovereign-telemetry-pillars"')) {
      injectBlocks.push(
        '  <meta name="x-sovereign-telemetry-pillars" content="posthog,sentry,ga4,gtm-consent-v2,langfuse-2500ms,cf-rum,w3c-traceparent,promptfoo" />',
      );
    }
    if (!/gtag\s*\(\s*['"]consent['"]\s*,\s*['"]default['"]/.test(next) && !next.includes("setDefaultConsentState(")) {
      next = next.replace(/<head(?:\s[^>]*)?>/i, opening => opening + "\n" +
        `  <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',security_storage:'granted',wait_for_update:500});</script>`,
      );
    }
    if (!next.includes("speculationrules")) {
      injectBlocks.push(
        `  <script type="speculationrules">{"prefetch":[{"source":"document","where":{"and":[{"selector_matches":"a[data-prefetch]"},{"href_matches":"/*"},{"not":{"href_matches":"/api/*"}},{"not":{"href_matches":"/admin*"}},{"not":{"href_matches":"/webhook*"}},{"not":{"href_matches":"/mcp*"}},{"not":{"href_matches":"/logout*"}}]},"eagerness":"conservative"}]}</script>`,
      );
    }
    if (injectBlocks.length > 0) {
      next = next.replace("</head>", `${injectBlocks.join("\n")}\n</head>`);
    }
  }

  if (next !== raw) {
    writeFileSync(htmlPath, next, "utf8");
    return true;
  }
  return false;
}

function migrateConsumerRepoVoiceKit(repoDir: string, repoName: string, edits: { voice: number }) {

  // 1. bricklabor.com voice-ai-intake & AGENTS.md
  if (repoName === "bricklabor.com") {
    const agentsMd = artifactPath(repoDir, "AGENTS.md");
    if (existsSync(agentsMd)) {
      const src = readFileSync(agentsMd, "utf8");
      const next = src.replace(
        /\*\*Voice storytelling:\*\*[^\n]+/g,
        "**Voice storytelling & intake:** use VoiceKit (`voicekit-mcp`, replacing ElevenLabs) for stories, voice booking and audio summaries. " + localSpeechPolicy,
      );
      if (next !== src) {
        writeFileSync(agentsMd, next, "utf8");
        edits.voice++;
      }
    }
    // WebSocket protocols, webhook payloads and authentication require a verified provider migration.
  }

  // 2. projectsites.dev Angular admin screens & worker env
  if (repoName === "projectsites.dev") {
    const mcpProvPath = artifactPath(repoDir, "apps/project-sites/frontend/src/app/pages/admin/sections/mcp-providers.ts");
    if (existsSync(mcpProvPath)) {
      const src = readFileSync(mcpProvPath, "utf8");
      if (!src.includes("id: 'voicekit'")) {
        const next = src.replace(
          "{ id: 'elevenlabs',",
          "{ id: 'voicekit',        label: 'VoiceKit', desc: 'Primary voice synthesis, real-time IVR & two-host podcast studio. Check current account access.', color: '#00E5FF', needsOauth: false, oauth_supported: false, group: 'AI Providers' },\n  { id: 'elevenlabs',",
        );
        if (next !== src) {
          writeFileSync(mcpProvPath, next, "utf8");
          edits.voice++;
        }
      }
    }
    const voiceCompPath = artifactPath(
      repoDir,
      "apps/project-sites/frontend/src/app/pages/admin/sections/voice/agent-settings.component.ts",
    );
    if (existsSync(voiceCompPath)) {
      const src = readFileSync(voiceCompPath, "utf8");
      const next = src.replace(
        "Voice ids are ElevenLabs ids — the provider itself is platform-managed and not editable here.",
        "Verify each voice ID against the selected VoiceKit account.",
      );
      if (next !== src) {
        writeFileSync(voiceCompPath, next, "utf8");
        edits.voice++;
      }
    }
    const envPath = artifactPath(repoDir, "apps/project-sites/src/types/env.ts");
    if (existsSync(envPath)) {
      const src = readFileSync(envPath, "utf8");
      if (!src.includes("VOICEKIT_API_KEY")) {
        const next = src.replace(
          "ELEVENLABS_API_KEY?: string;",
          "/** VoiceKit primary API key & voice override. */\n  VOICEKIT_API_KEY?: string;\n  VOICEKIT_VOICE_ID?: string;\n  VOICEKIT_AGENT_ID?: string;\n  ELEVENLABS_API_KEY?: string;",
        );
        if (next !== src) {
          writeFileSync(envPath, next, "utf8");
          edits.voice++;
        }
      }
    }
  }

  // 3. mission.megabyte.space
  if (repoName === "mission.megabyte.space") {
    for (const rel of ["src/index.ts", "src/automations.ts"]) {
      const p = artifactPath(repoDir, rel);
      if (existsSync(p)) {
        const src = readFileSync(p, "utf8");
        if (!src.includes("VOICEKIT_API_KEY")) {
          const next = src.replace(
            "ELEVENLABS_API_KEY?: string;",
            "VOICEKIT_API_KEY?: string;\n  ELEVENLABS_API_KEY?: string;",
          );
          if (next !== src) {
            writeFileSync(p, next, "utf8");
            edits.voice++;
          }
        }
      }
    }
  }

  // 4. install.doctor
  if (repoName === "install.doctor") {
    // Credentials belong in scoped bindings, never in generated shell startup exports.
    const secDocPath = artifactPath(repoDir, "docs/customization/secrets.md");
    if (existsSync(secDocPath)) {
      const src = readFileSync(secDocPath, "utf8");
      if (!src.includes("VOICEKIT_API_KEY")) {
        const next = src.replace(
          "| `ELEVENLABS_API_KEY`",
          "| `VOICEKIT_API_KEY`               | Primary VoiceKit API key for real-time voice agents, two-host Podcast Studio, and Neural TTS (replaces ElevenLabs) |\n| `ELEVENLABS_API_KEY`",
        );
        if (next !== src) {
          writeFileSync(secDocPath, next, "utf8");
          edits.voice++;
        }
      }
    }
  }
}

function readArtifact(repoDir: string, relative: string): string {
  try {
    const path = artifactPath(repoDir, relative);
    return lstatSync(path).isFile() ? readFileSync(path, "utf8").trim() : "";
  } catch {
    return "";
  }
}

function readManifest(repoDir: string): Record<string, unknown> | undefined {
  try {
    const value: unknown = JSON.parse(readArtifact(repoDir, "theme.tools.json"));
    if (value && typeof value === "object" && !Array.isArray(value)) return value as Record<string, unknown>;
  } catch {
    // Retain malformed input for the owner to repair.
  }
  return undefined;
}

function validDisclosure(text: string): boolean {
  const expiries = text.split(/\r?\n/).filter(line => /^Expires:/i.test(line));
  if (expiries.length !== 1) return false;
  const expires = expiries[0].slice("Expires:".length).trim();
  return isRecordedInstant(expires) && Date.parse(expires) > Date.now()
    && /^Contact:[ \t]*[a-z][a-z0-9+.-]*:\S+[ \t]*$/im.test(text);
}

function inspectArtifacts(repoDir: string, repoName: string) {
  const has = (path: string) => Boolean(readArtifact(repoDir, path));
  const publicRoot = existsSync(join(repoDir, "frontend/public")) ? "frontend/public" : "public";
  const asset = (name: string) => has(publicRoot + "/" + name);
  const manifest = readManifest(repoDir);
  return {
    agentsMdReady: has("AGENTS.md"),
    claudeMdReady: has("CLAUDE.md"),
    openSpecReady: has("openspec/project.md"),
    securityTxtReady: validDisclosure(readArtifact(repoDir, publicRoot + "/.well-known/security.txt")),
    llmsTxtReady: asset("llms.txt"),
    robotsTxtReady: asset("robots.txt"),
    themeToolsV2Ready: manifest?.schemaVersion === 2 && manifest.project === repoName &&
      manifest.runtimeAdapterPath === "src/theme-tools-thin-shell.ts" &&
      Array.isArray(manifest.boundPackages) && manifest.boundPackages.includes("@theme.tools/ui") &&
      manifest.boundPackages.every(name => typeof name === "string" && name.trim().length > 0),
    thinShellAdapterReady: has("src/theme-tools-thin-shell.ts"),
    openSpecProposalReady: has("openspec/changes/streamline-theme-tools-28-library-adoption/proposal.md"),
  };
}

function bootstrapRepository(repoDir: string, repoName: string, edits: { html: number; voice: number }) {
  projectDomain(repoName);
  function create(relative: string, generate: () => string) {
    const path = artifactPath(repoDir, relative);
    if (existsSync(path)) return;
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, generate(), { flag: "wx" });
  }

  create("AGENTS.md", () => buildAgentsMd(repoName));
  create("CLAUDE.md", () => buildClaudeMd(repoName));
  create("openspec/project.md", () => buildOpenSpecProjectMd(repoName));

  const frontend = existsSync(artifactPath(repoDir, "frontend/public", true));
  const assets = [
    [".well-known/security.txt", buildSecurityTxt],
    ["llms.txt", buildLlmsTxt],
    ["robots.txt", buildRobotsTxt],
  ] as const;
  for (const [name, build] of assets) {
    const primary = "public/" + name;
    const alternate = "frontend/public/" + name;
    create(primary, () => {
      const sources = [...(frontend ? [alternate] : []), ...(name === "llms.txt" ? [name] : [])];
      for (const source of sources) {
        const path = artifactPath(repoDir, source);
        if (existsSync(path)) return readFileSync(path, "utf8");
      }
      return build(repoName);
    });
    if (frontend) create(alternate, () => readFileSync(artifactPath(repoDir, primary), "utf8"));
  }

  // 7. Enhance primary index.html entrypoints
  for (const rel of [
    "index.html",
    "frontend/index.html",
    "apps/web/index.html",
    "public/index.html",
    "site/index.html",
    "angular/src/index.html",
    "src/index.html",
    "src-web/index.html",
  ]) {
    if (enhanceIndexHtmlFile(artifactPath(repoDir, rel))) {
      edits.html++;
    }
  }

  // 8. Consumer VoiceKit documentation and settings
  migrateConsumerRepoVoiceKit(repoDir, repoName, edits);

  // 9. Streamlined theme.tools.json v2 manifest
  const ttJsonPath = artifactPath(repoDir, "theme.tools.json");
  if (!existsSync(ttJsonPath)) {
    create("theme.tools.json", () => buildThemeToolsJsonV2(repoName));
  } else {
    const prior = readManifest(repoDir);
    if (prior?.schemaVersion === 1) {
      const defaults = JSON.parse(buildThemeToolsJsonV2(repoName));
      const upgraded = { ...defaults, ...prior, schemaVersion: 2 };
      const chain = upgraded.voiceAndMediaEngine?.fallbackChain;
      if (Array.isArray(chain) && chain.length === 3 && chain[0] === "voicekit"
        && chain[1] === "melotts-workers-ai" && chain[2] === "piper-local") {
        upgraded.voiceAndMediaEngine.fallbackChain = defaults.voiceAndMediaEngine.fallbackChain;
      }
      writeFileSync(ttJsonPath, JSON.stringify(upgraded, null, 2) + "\n", "utf8");
    }
  }

  create("src/theme-tools-thin-shell.ts", () => buildThinShellRuntimeAdapterTs(repoName));
  create("openspec/changes/streamline-theme-tools-28-library-adoption/proposal.md",
    () => buildOpenSpecThemeToolsProposalMd(repoName));
}

export async function runFleet55RepoMultiAxisConvergence(options?: {
  readonly reposRoot?: string;
  readonly preserveCleanRepos?: readonly string[];
}): Promise<{
  readonly ok: boolean;
  readonly reposRoot: string;
  readonly totalRepositories: number;
  readonly incompleteRepositories: readonly {
    readonly repoName: string;
    readonly failed: boolean;
    readonly missing: readonly string[];
  }[];
  readonly agentsMdConverged: number;
  readonly claudeMdConverged: number;
  readonly openSpecConverged: number;
  readonly securityTxtConverged: number;
  readonly llmsTxtConverged: number;
  readonly robotsTxtConverged: number;
  readonly themeToolsV2Converged: number;
  readonly thinShellAdapterConverged: number;
  readonly openSpecProposalConverged: number;
  readonly htmlFilesEnhancedTotal: number;
  readonly voicekitCodeEditsTotal: number;
}> {
  const reposRoot = options?.reposRoot ?? defaultReposRoot();
  if (!reposRoot.trim() || !lstatSync(reposRoot).isDirectory()) throw new Error("Expected a local repository root");
  const preserveCleanSet = new Set(options?.preserveCleanRepos ?? []);
  const repoNames = readdirSync(reposRoot, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith("."))
    .map((e) => e.name)
    .sort();

  const results = repoNames.map(repoName => {
    const repoDir = join(reposRoot, repoName);
    const edits = { html: 0, voice: 0 };
    let failed = false;
    try {
      if (!preserveCleanSet.has(repoName)) bootstrapRepository(repoDir, repoName, edits);
    } catch {
      failed = true;
    }
    const ready = inspectArtifacts(repoDir, repoName);
    const missing = Object.entries(ready).filter(([, found]) => !found).map(([key]) => key);
    return { ...ready, repoName, failed, missing, htmlFilesEnhanced: edits.html, voicekitCodeEdits: edits.voice };
  });
  const incompleteRepositories = results
    .filter(result => result.failed || result.missing.length)
    .map(({ repoName, failed, missing }) => ({ repoName, failed, missing }));

  return {
    ok: results.length > 0 && incompleteRepositories.length === 0,
    incompleteRepositories,
    reposRoot,
    totalRepositories: results.length,
    agentsMdConverged: results.filter((r) => r.agentsMdReady).length,
    claudeMdConverged: results.filter((r) => r.claudeMdReady).length,
    openSpecConverged: results.filter((r) => r.openSpecReady).length,
    securityTxtConverged: results.filter((r) => r.securityTxtReady).length,
    llmsTxtConverged: results.filter((r) => r.llmsTxtReady).length,
    robotsTxtConverged: results.filter((r) => r.robotsTxtReady).length,
    themeToolsV2Converged: results.filter((r) => r.themeToolsV2Ready).length,
    thinShellAdapterConverged: results.filter((r) => r.thinShellAdapterReady).length,
    openSpecProposalConverged: results.filter((r) => r.openSpecProposalReady).length,
    htmlFilesEnhancedTotal: results.reduce((acc, r) => acc + r.htmlFilesEnhanced, 0),
    voicekitCodeEditsTotal: results.reduce((acc, r) => acc + r.voicekitCodeEdits, 0),
  };
}

if (import.meta.main) {
  try {
    const { values } = parseArgs({ options: {
      root: { type: "string", multiple: true },
      "preserve-clean": { type: "string", multiple: true },
    } });
    if (values.root && values.root.length !== 1) throw new Error("Specify one repository root");
    const reposRoot = values.root?.[0] ?? defaultReposRoot();
    if (!reposRoot.trim()) throw new Error("Expected a nonempty root");
    const preserveCleanRepos = values["preserve-clean"]?.flatMap(value => value.split(",")).map(name => name.trim());
    if (preserveCleanRepos?.includes("")) throw new Error("Expected repository names");
    const summary = await runFleet55RepoMultiAxisConvergence({ reposRoot, preserveCleanRepos });
    console.log(JSON.stringify(summary, null, 2));
    if (!summary.ok) process.exitCode = 1;
  } catch (err) {
    console.error(err);
    process.exitCode = 1;
  }
}

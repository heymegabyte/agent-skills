#!/usr/bin/env -S node --experimental-strip-types
// Read-only adapter for owner-approved published revisions. Node 24.
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

if (import.meta.main) {
  console.error(
    "Legacy editorial publishing is disabled. Use the requested project's authorized editorial release workflow.",
  );
  process.exitCode = 78;
}
export interface RepoMetadata {
  repo: string;
  domain: string;
  category: 'content-site' | 'saas-platform' | 'ai-control-plane' | 'workstation-infra' | 'shared-library';
  wave: 1 | 2 | 3;
  summary: string;
  focusKeyphrase: string;
  articleTitle: string;
  slug: string;
  dependencies: string[];
  scripts: string[];
}

export interface CanonicalBlogFigure {
  readonly id: string;
  readonly applicationCode?: string;
  readonly width?: number;
  readonly height?: number;
  readonly svg: string;
  readonly alt: string;
  readonly caption: string;
}

export interface CanonicalBlogWidget {
  readonly id: string;
  readonly applicationCode?: string;
  readonly type: string;
  readonly data: unknown;
}

export interface CanonicalCitationSource {
  readonly sourceId: string;
  readonly number: number;
  readonly title: string;
  readonly canonicalUrl: string;
  readonly publisher: string;
  readonly authorityTier:
    | 'primary_specification'
    | 'peer_reviewed_research'
    | 'official_vendor_docs'
    | 'empirical_benchmark'
    | 'industry_analysis';
  readonly contentSha256: string;
  readonly retrievedAt: string;
  readonly r2SnapshotKey: string;
  readonly sectionLocator: string;
  readonly excerptOrParaphrase: string;
  readonly claimId: string;
  readonly claimStatement: string;
  readonly backlinkIds: readonly string[];
}

export interface CanonicalEditorialWorkflowLedger {
  readonly stage6VisualPlan: { readonly totalVisualPlacements: number };
  readonly stage8ReleaseGateAndReview: { readonly checksPassed: number };
  readonly [stage: string]: unknown;
}
export interface CanonicalBlogPostDocument {
  readonly schemaVersion: 1;
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly keyphrase: string;
  readonly date: string;
  readonly dateModified: string;
  readonly author: string;
  readonly tags: readonly string[];
  readonly desk: string;
  readonly platforms: readonly string[];
  readonly difficulty: 'beginner' | 'intermediate' | 'advanced';
  readonly format: 'guide' | 'deep-dive' | 'reference';
  readonly status: 'published';
  readonly publishedRevisionId: string;
  readonly previousPublishedRevisionId?: string;
  readonly evidence: {
    readonly kind: 'hands-on' | 'researched';
    readonly summary: string;
    readonly date: string;
    readonly environment: string;
    readonly limitations: string;
  };
  readonly heroImage: {
    readonly src: string;
    readonly alt: string;
    readonly width?: number;
    readonly height?: number;
  };
  readonly figures: readonly CanonicalBlogFigure[];
  readonly faq: readonly { readonly q: string; readonly a: string }[];
  readonly widgets: readonly CanonicalBlogWidget[];
  readonly bibliography?: readonly CanonicalCitationSource[];
  readonly workflowLedger?: CanonicalEditorialWorkflowLedger;
  readonly body: string;
}

function repositoriesRoot() {
  const local = path.join(homedir(), 'emdash', 'repositories');
  return path.resolve(
    process.env.ESTATE_REPOS_ROOT || (fs.existsSync(local) ? local : path.join(homedir(), 'ai', 'repos')),
  );
}

// Suggested topics only. Never treat a suggestion as published content.
const WAVE_1 = new Set([
  "megabyte.space",
  "projectsites.dev",
  "template.projectsites.dev",
  "bricklabor.com",
  "njsk.org",
  "soupl.ink",
  "lonemountainglobal.com",
  "musicblobs.com",
  "videoblobs.com",
  "thebestsites.com",
]);

const WAVE_2 = new Set([
  "deskl.ink",
  "gitl.ink",
  "skillsl.ink",
  "swarml.ink",
  "crawl.cheap",
  "browse.tools",
  "desktop.tools",
  "desktop.management",
  "tomy.house",
  "oneprompt.site",
  "pdf.kitchen",
  "inbox.vision",
  "fundl.ink",
  "open-seo",
  "ghost.claims",
  "bz.rocks",
]);

export const CURATED_TOPICS: Record<
  string,
  { title: string; keyphrase: string; summary: string; category: RepoMetadata["category"]; domain?: string }
> = {
  "megabyte.space": {
    title: "Edge-Native Product Engineering at Scale: How Megabyte Labs Ships Autonomous Web Properties",
    keyphrase: "edge-native product engineering",
    summary: "Cloudflare Workers, Hono RPC, D1/Neon dataplanes, and autonomous multi-agent verification loops powering the Megabyte Labs ecosystem.",
    category: "content-site",
  },
  "projectsites.dev": {
    title: "Autonomous Site Synthesis: Turning Single-Prompt Briefs into Verified Edge Applications",
    keyphrase: "autonomous site synthesis",
    summary: "Multi-stage AI site generation, DTCG OKLCH design token compilation, and automated 6-breakpoint Playwright visual convergence.",
    category: "saas-platform",
  },
  "template.projectsites.dev": {
    title: "Designing W3C DTCG 2025.10 OKLCH Token Systems for High-Contrast Edge Web Templates",
    keyphrase: "OKLCH design token architecture",
    summary: "Perceptually uniform OKLCH color spaces, WCAG AAA contrast guarantees, and zero-CLS React 19 + Vite template primitives.",
    category: "shared-library",
  },
  "bricklabor.com": {
    title: "Deterministic Local Service Dispatch: Flat-Rate Property Operations with Real-Time Crew Scheduling",
    keyphrase: "flat-rate property service dispatch",
    summary: "Transparent $50/hr property labor booking, geospatial crew routing, Stripe Link checkout, and instant SMS dispatch in Newark NJ.",
    category: "content-site",
  },
  "njsk.org": {
    title: "High-Trust Nonprofit Digital Architecture: Maximizing Donor Conversion and Community Program Reach",
    keyphrase: "nonprofit donor conversion architecture",
    summary: "Accessible, zero-friction donor acquisition, transparent impact telemetry, and dignity-first community service portals for New Jersey communities.",
    category: "content-site",
  },
  "soupl.ink": {
    title: "Zero-Latency Kiosk Engineering for Community Meal Operations at St. John's Soup Kitchen",
    keyphrase: "community meal kiosk engineering",
    summary: "Offline-resilient touch kiosk workflows, high-contrast WCAG AAA accessibility, and real-time guest intake telemetry.",
    category: "content-site",
  },
  "lonemountainglobal.com": {
    title: "Global Supply Chain & Advisory Portals: Engineering High-Assurance Enterprise Web Presence",
    keyphrase: "enterprise advisory web architecture",
    summary: "Zero-axe-violation accessibility, verified portfolio telemetry, AVIF/WebP responsive media pipelines, and sub-50ms global TTFB.",
    category: "content-site",
  },
  "musicblobs.com": {
    title: "Progressive Web Audio Pipelines: Low-Latency Streaming and Offline Caching for Music Lovers",
    keyphrase: "progressive web audio architecture",
    summary: "Web Audio API DSP graphs, IndexedDB chunked media caching, MediaSession lock-screen controls, and gapless playback.",
    category: "content-site",
  },
  "videoblobs.com": {
    title: "Edge-Accelerated Video Delivery and Frame-Accurate Browser Playback Architecture",
    keyphrase: "edge video delivery architecture",
    summary: "Adaptive HLS/DASH byte-range streaming on Cloudflare R2, WebCodecs hardware decoding, and interactive timeline scrubbing.",
    category: "content-site",
  },
  "thebestsites.com": {
    title: "Curation Engineering: How Structured Metadata, JSON-LD, and Visual Audits Power Web Discovery",
    keyphrase: "structured web curation engineering",
    summary: "Automated Lighthouse/Playwright quality scoring, canonical OpenGraph verification, and high-signal directory indexing.",
    category: "content-site",
  },
  "deskl.ink": {
    title: "Orchestrating Multi-Agent Coding Swarms Inside an Isolated Cross-Platform Electron Workbench",
    keyphrase: "multi-agent coding workbench",
    summary: "Git worktree isolation, PTY multiplexer streams, MCP tool bridges, and real-time diff review for parallel coding agents.",
    category: "ai-control-plane",
  },
  "gitl.ink": {
    title: "Grid-First Repository Intelligence: Operating 50+ GitHub Codebases from a Unified Edge Control Plane",
    keyphrase: "multi-repository control plane",
    summary: "Atomic catalog admission, cross-repo CI drift detection, webhook fan-in, and sub-second repository status matrices.",
    category: "saas-platform",
  },
  "skillsl.ink": {
    title: "Portable AI Agent Skills: Why Modular SKILL.md Routing Beats Monolithic Prompt Rules",
    keyphrase: "portable AI agent skills",
    summary: "Progressive-disclosure skill graphs, MCP gateway token compression from 50K to 1K tokens, and cross-harness portability across 32+ coding tools.",
    category: "ai-control-plane",
  },
  "swarml.ink": {
    title: "Autonomous Company Governance: Running 40+ Specialized AI Agents with Paperclip and Tri-Harness Routing",
    keyphrase: "autonomous AI agent governance",
    summary: "Boardroom multi-agent conferences, hierarchical issue delegation, watchdog SLOs, and cost-aware Claude/Codex/DeepSeek/Ollama routing.",
    category: "ai-control-plane",
  },
  "crawl.cheap": {
    title: "Firecrawl-Compatible Edge Scraping: High-Throughput Markdown Extraction for RAG and AI Agents",
    keyphrase: "edge web scraping for AI agents",
    summary: "OpenAPI contract parity, headless browser rendering pools, anti-bot etiquette, and deterministic HTML-to-Markdown distillation.",
    category: "saas-platform",
  },
  "browse.tools": {
    title: "Cloudflare-Native Browser Automation: Tamper-Evident Audit Logs and Remote CDP Session Multiplexing",
    keyphrase: "cloud browser automation infrastructure",
    summary: "Isolated remote browser contexts, CDP WebSocket proxying, compliance audit filtering, and deterministic DOM snapshotting.",
    category: "saas-platform",
  },
  "desktop.tools": {
    title: "Ephemeral Cloud Sandboxes: Sub-Second Workspace Provisioning and Browser VNC Streaming",
    keyphrase: "ephemeral cloud development sandboxes",
    summary: "Daytona-style container lifecycle orchestration, copy-on-write filesystem snapshots, and zero-trust WebSocket desktop streaming.",
    category: "saas-platform",
  },
  "desktop.management": {
    title: "Declarative Fleet Enrollment and Self-Healing Workstation Telemetry Across Heterogeneous Hosts",
    keyphrase: "declarative workstation fleet management",
    summary: "Automated host enrollment, drift remediation, OSquery/systemd health probes, and remote diagnostic playbooks.",
    category: "workstation-infra",
  },
  "oneprompt.site": {
    title: "Dual-Protocol AI Gateway Design: Speaking Native OpenAI and Anthropic Schemas at the Cloudflare Edge",
    keyphrase: "dual-protocol AI gateway",
    summary: "Streaming SSE translation, tenant-scoped rate limiting, automatic provider failover, and micro-USD token accounting.",
    category: "saas-platform",
  },
  "pdf.kitchen": {
    title: "Prompt-to-PDF Rendering Engines: Deterministic Print Typography and Paged Media in the Browser",
    keyphrase: "deterministic prompt-to-PDF rendering",
    summary: "CSS Paged Media layout, vector chart embedding, real-time split-pane preview, and zero-server-state PDF compilation.",
    category: "saas-platform",
  },
  "inbox.vision": {
    title: "Edge-Native Transactional and Marketing Email Infrastructure with Real-Time Deliverability Telemetry",
    keyphrase: "edge transactional email architecture",
    summary: "DKIM/SPF/DMARC alignment, Amazon SES + Cloudflare Email Routing pipelines, bounce suppression, and PostHog funnel attribution.",
    category: "saas-platform",
  },
  "fundl.ink": {
    title: "AI-Assisted Grant Research and Zero-Friction Donor Checkout for Modern Nonprofits",
    keyphrase: "AI grant research and fundraising",
    summary: "Automated foundation matching, donor conversion recovery, Cloudflare Worker edge routing, and Stripe Link recurring giving.",
    category: "saas-platform",
  },
  "open-seo": {
    title: "Open-Source Search and GEO Intelligence: Auditing Technical SEO and LLM Citation Visibility",
    keyphrase: "open-source SEO and GEO auditing",
    summary: "DataForSEO v3 keyword intelligence, SERP overlap clustering, structured schema validation, and AI citation tracking.",
    category: "saas-platform",
  },
  "ghost.claims": {
    title: "Acoustic & Electromagnetic Anomaly Telemetry: Building High-Integrity Sensor Dossiers on the Web",
    keyphrase: "sensor telemetry web dossier",
    summary: "Time-series signal visualization, immutable evidence hashing, interactive audio playback, and structured investigative archives.",
    category: "content-site",
  },
  "bz.rocks": {
    title: "Interactive Web Audio Synthesis: Building Generative Musical Experiences with Zero External Samples",
    keyphrase: "interactive Web Audio synthesis",
    summary: "Custom oscillator topologies, convolution reverb impulse synthesis, requestAnimationFrame WebGL visualizers, and deterministic audio scheduling.",
    category: "content-site",
  },
  "theme.tools": {
    title: "The 28-Library Canonical Monorepo: Unifying Design Tokens, UI Primitives, and SaaS Engines in @theme.tools",
    keyphrase: "canonical design token and SaaS monorepo",
    summary: "W3C DTCG 2025.10 OKLCH tokens, 675 accessible UI components, ArticleDocument v1.0.0 blog engine, and 15 CF-native SaaS modules.",
    category: "shared-library",
  },
  "install.doctor": {
    title: "Idempotent Cross-Platform Workstation Provisioning: Dotfiles, Chezmoi, and Automated System Hardening",
    keyphrase: "idempotent workstation provisioning",
    summary: "Declarative macOS/Linux/Windows bootstrap pipelines, encrypted secret injection, and continuous drift verification.",
    category: "workstation-infra",
  },
  "agent-skills": {
    title: "Engineering the Autonomous Product-Building OS: 23 Skill Categories, 28 Agents, and Total Convergence",
    keyphrase: "autonomous AI engineering skills OS",
    summary: "Progressive-disclosure skill routing, OpenSpec architectural governance, Langfuse fail-open tracing, and multi-axis UI convergence.",
    category: "ai-control-plane",
  },
  "aidl.ink": {
    title: "Zero-Friction Mutual Aid Dispatch: Real-Time Community Request Routing and Verified Fulfillment",
    keyphrase: "mutual aid dispatch architecture",
    summary: "Geospatial neighbor matching, privacy-preserving intake forms, SMS notification fan-out, and transparent fulfillment ledgers.",
    category: "saas-platform",
  },
  "apply.help": {
    title: "AI-Guided Benefits & Career Application Assistance: Eliminating Bureaucratic Friction at the Edge",
    keyphrase: "automated application assistance workflows",
    summary: "Structured form synthesis, eligibility rule evaluation, WCAG AAA accessible step wizards, and document readiness checklists.",
    category: "saas-platform",
  },
  "browse.computer": {
    title: "Zero-Trust Remote Browser Workspaces: Streaming Isolated Chromium Contexts Over Low-Latency WebRTC",
    keyphrase: "isolated remote browser workspaces",
    summary: "Ephemeral container sandboxes, hardware-accelerated WebRTC frame streaming, and deterministic credential isolation.",
    category: "saas-platform",
  },
  "cloudflare-os": {
    title: "Cloudflare-Native Operating Primitives: Unifying Workers, D1, R2, Queues, and Durable Objects",
    keyphrase: "Cloudflare Workers edge operating system",
    summary: "Zero-cold-start V8 isolates, globally replicated D1 read replicas, transactional Durable Object state machines, and Hono RPC.",
    category: "shared-library",
    domain: "os.megabyte.space",
  },
  "coolify-host-config": {
    title: "Self-Healing PaaS Infrastructure: Declarative Coolify Host Provisioning, Traefik TLS, and Promtail Telemetry",
    keyphrase: "declarative Coolify host orchestration",
    summary: "Automated Docker Swarm/Compose reconciliation, zero-downtime rolling container deploys, and centralized Loki/Prometheus scraping.",
    category: "workstation-infra",
    domain: "coolify.megabyte.space",
  },
  "coolify.megabyte.space": {
    title: "Sovereign Container Control Plane: Multi-Tenant Service Orchestration and Automated Rollbacks on Coolify",
    keyphrase: "sovereign container control plane",
    summary: "Git-triggered buildpacks, isolated bridge networks, automated healthcheck probes, and encrypted offsite volume snapshots.",
    category: "workstation-infra",
  },
  "grafana.megabyte.space": {
    title: "Full-Stack Observability Dashboards: Correlating Prometheus Metrics, Loki Logs, and Tempo Traces",
    keyphrase: "unified observability dashboard architecture",
    summary: "SLO burn-rate alerting, Tailscale mesh exporter scraping, and sub-second PromQL/LogQL anomaly drilldowns.",
    category: "workstation-infra",
  },
  "health.megabyte.space": {
    title: "Continuous Infrastructure Health Synthesis: Multi-Region Blackbox Probing and Automated Remediation",
    keyphrase: "continuous infrastructure health probing",
    summary: "Synthetic HTTP/TCP/TLS endpoint checks, latency histogram aggregation, and self-healing systemd/container restarts.",
    category: "workstation-infra",
  },
  "inboxl.ink": {
    title: "Programmable Email Routing and AI Triage: Turning Inbound Messages into Structured Webhook Events",
    keyphrase: "programmable inbound email routing",
    summary: "MIME stream parsing at the Cloudflare edge, attachment virus/hash verification, and deterministic JSON webhook dispatch.",
    category: "saas-platform",
  },
  "indie-music-toolkit": {
    title: "Open-Source Audio Mastering and Release Distribution Automation for Independent Artists",
    keyphrase: "independent music release automation",
    summary: "LUFS loudness normalization, ISRC metadata embedding, stem packaging, and multi-platform distribution checklists.",
    category: "shared-library",
    domain: "music.megabyte.space",
  },
  "legion.megabyte.space": {
    title: "Distributed GPU Inference Node Orchestration: High-Throughput Local LLM Serving on RTX Workstations",
    keyphrase: "distributed local GPU LLM inference",
    summary: "Ollama/vLLM model warming, Tailscale zero-trust mesh routing, VRAM pressure eviction, and LiteLLM health registration.",
    category: "workstation-infra",
  },
  "llm.megabyte.space": {
    title: "Enterprise AI Gateway Engineering: Multi-Provider Fallback, Cost Accounting, and Langfuse Telemetry",
    keyphrase: "multi-provider LLM gateway architecture",
    summary: "OpenAI-compatible proxy routing across Claude, Codex, DeepSeek, Gemini, and local GPU nodes with 2500ms fail-open tracing.",
    category: "ai-control-plane",
  },
  "mission.megabyte.space": {
    title: "Real-Time Fleet Mission Control: Visualizing Multi-Agent Execution Graphs and Deployment Posture",
    keyphrase: "multi-agent mission control dashboard",
    summary: "Live heartbeat telemetry, cross-repository CI/CD status matrices, and interactive incident escalation timelines.",
    category: "ai-control-plane",
  },
  "music.megabyte.space": {
    title: "Lossless Cloud Audio Library & Spatial Web Player: Engineering Studio-Grade Browser Listening",
    keyphrase: "lossless web audio player architecture",
    summary: "FLAC/Opus adaptive transcoding, real-time FFT spectrum analysis, and synchronized cross-device playback state.",
    category: "content-site",
  },
  "nyfoldingbox.com": {
    title: "B2B Custom Packaging & Die-Line Estimation Portals: Modernizing Industrial Manufacturing on the Web",
    keyphrase: "custom packaging estimation web portal",
    summary: "Interactive 3D box dimension calculators, instant quote generation, and high-speed product catalog filtering.",
    category: "content-site",
  },
  "omen.megabyte.space": {
    title: "High-Frequency Workstation Compute & Background Agent Execution on Dedicated Linux Hardware",
    keyphrase: "dedicated Linux agent compute node",
    summary: "Systemd service supervision, cgroup v2 resource isolation, NVMe scratch pools, and automated thermal throttling guards.",
    category: "workstation-infra",
  },
  "pdf.megabyte.space": {
    title: "Serverless Document Transformation Pipelines: High-Fidelity HTML-to-PDF and OCR Extraction at Scale",
    keyphrase: "serverless PDF transformation pipeline",
    summary: "Headless Chromium print rendering, PDF/A archival compliance, cryptographic signature stamping, and R2 artifact caching.",
    category: "saas-platform",
  },
  "pdfl.ink": {
    title: "Instant Permalink Document Sharing with Granular Access Controls and View Telemetry",
    keyphrase: "secure PDF permalink sharing",
    summary: "Edge-cached PDF streaming, expiring signed URLs, page-by-page engagement heatmaps, and zero-download viewer mode.",
    category: "saas-platform",
  },
  "proxmox.megabyte.space": {
    title: "Declarative Virtualization Clusters: Automating Proxmox VE KVM Templates, ZFS Pools, and Tailscale Subnets",
    keyphrase: "declarative Proxmox VE virtualization",
    summary: "Cloud-Init VM provisioning, LXC container snapshots, ZFS scrub scheduling, and automated offsite backup verification.",
    category: "workstation-infra",
  },
  "pulse.megabyte.space": {
    title: "Sub-Minute Uptime & Synthetic Transaction Monitoring Across 50+ Production Edge Domains",
    keyphrase: "synthetic edge uptime monitoring",
    summary: "Distributed TLS/HTTP/DNS checks, instant Slack/Mattermost incident webhooks, and public status page synchronization.",
    category: "workstation-infra",
  },
  "qal.ink": {
    title: "Autonomous Six-Breakpoint Visual & Accessibility QA: Catching Layout Regressions Before Production",
    keyphrase: "automated multi-breakpoint visual QA",
    summary: "Playwright v1.63+ viewport matrices, axe-core WCAG 2.2 AA/AAA enforcement, and perceptual pixel-diff convergence.",
    category: "saas-platform",
  },
  "questionl.ink": {
    title: "Adaptive Diagnostic Interviews: Branching Decision Trees and Structured Requirements Discovery",
    keyphrase: "adaptive diagnostic interview engine",
    summary: "Dynamic question pruning, Zod-validated response schemas, and automated OpenSpec specification synthesis.",
    category: "saas-platform",
  },
  "status.charity": {
    title: "Transparent Public Status Pages for Nonprofits and Civic Infrastructure at Zero Hosting Cost",
    keyphrase: "nonprofit public status page",
    summary: "Cloudflare Workers edge rendering, historical uptime SLA ledgers, RSS incident feeds, and accessible status badges.",
    category: "content-site",
  },
  "status.megabyte.space": {
    title: "Estate-Wide Service Level Objective (SLO) Ledger: Real-Time Availability Across All Megabyte Labs Systems",
    keyphrase: "estate-wide SLO status ledger",
    summary: "Aggregated multi-zone health rollups, error-budget burn tracking, and tamper-evident incident postmortems.",
    category: "workstation-infra",
  },
  "test.megabyte.space": {
    title: "Pre-Production Canary & Chaos Staging Environments: Verifying Edge Workers Under Synthetic Load",
    keyphrase: "edge worker canary staging",
    summary: "Isolated preview bindings, deterministic fault injection, latency regression gates, and automated rollback drills.",
    category: "workstation-infra",
  },
  "tomy.house": {
    title: "Local-First Smart Home & Property Automation: Bridging Matter, Home Assistant, and Edge Webhooks",
    keyphrase: "local-first smart home automation",
    summary: "Zero-cloud-dependency device state machines, encrypted remote tunnel access, and energy consumption telemetry.",
    category: "workstation-infra",
  },
  "ubuntu.megabyte.space": {
    title: "Hardened Ubuntu Server Control Plane: Running Paperclip, PostgreSQL, and 40+ Autonomous Agent Runtimes",
    keyphrase: "hardened Ubuntu autonomous agent server",
    summary: "Systemd user services, unattended security upgrades, Tailscale SSH ACLs, and high-concurrency Node 24/Bun worker pools.",
    category: "workstation-infra",
  },
  "zen.megabyte.space": {
    title: "Minimalist Focus & Distraction-Free Engineering Environments for Deep Technical Work",
    keyphrase: "distraction-free engineering workspace",
    summary: "Keyboard-first navigation, perceptual dark-mode contrast, ambient soundscapes, and zero-telemetry local state.",
    category: "content-site",
  },
};

export function inferRepoMetadata(repoName: string): RepoMetadata {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(repoName)) throw Error('Invalid project name');
  const dir = path.join(repositoriesRoot(), repoName);
  const folder = fs.lstatSync(dir, { throwIfNoEntry: false });
  if (folder && !folder.isDirectory()) throw Error('Expected physical project directory');
  const file = path.join(dir, 'package.json');
  const stat = fs.lstatSync(file, { throwIfNoEntry: false });
  if (stat && !stat.isFile()) throw Error('Expected regular manifest');
  const pkg: unknown = stat ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  if (!record(pkg)) throw Error('Invalid project manifest');
  const deps = Object.keys({
    ...(record(pkg.dependencies) ? pkg.dependencies : {}),
    ...(record(pkg.devDependencies) ? pkg.devDependencies : {}),
  });
  const scripts = record(pkg.scripts) ? Object.keys(pkg.scripts) : [];
  const curated = Object.hasOwn(CURATED_TOPICS, repoName) ? CURATED_TOPICS[repoName] : undefined;
  const wave: 1 | 2 | 3 = WAVE_1.has(repoName) ? 1 : WAVE_2.has(repoName) ? 2 : 3;

  const domain = curated?.domain || (repoName.includes('.') ? repoName : `${repoName}.megabyte.space`);
  const focusKeyphrase = curated?.keyphrase || `${repoName.replace(/[.-]/g, ' ')} architecture`;
  const articleTitle =
    curated?.title ||
    `Production Architecture & Engineering Guide for ${repoName}: Edge Reliability, Type Safety, and Verification`;
  const summary =
    curated?.summary ||
    (typeof pkg.description === 'string' && pkg.description.length > 20
      ? pkg.description
      : `Comprehensive technical reference and operational playbook for ${repoName} (${domain}) within the Megabyte Labs ecosystem.`);
  const category = curated?.category || 'saas-platform';

  const slug = focusKeyphrase
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return {
    repo: repoName,
    domain,
    category,
    wave,
    summary,
    focusKeyphrase,
    articleTitle,
    slug,

    dependencies: deps,
    scripts,
  };
}

function prose(markdown: string): string {
  let fence = '';
  return markdown
    .split(/\r?\n/)
    .filter((line) => {
      const match = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
      if (fence) {
        if (match && match[1].startsWith(fence) && !match[2].trim()) fence = '';
        return false;
      }
      if (!match || (match[1][0] === '`' && match[2].includes('`'))) return true;
      fence = match[1];
      return false;
    })
    .join('\n');
}
export function computeSubstantiveWords(markdown: string): number {
  const stripped = prose(markdown)
    .replace(/^---\n[\s\S]*?\n---(?:\n|$)/, '')
    .replace(/\{\{(?:widget|figure):[a-z0-9-]+\}\}/g, ' ')
    .replace(/^\|.*\|$/gm, ' ')
    .replace(/!\[.*?\]\(.*?\)/g, ' ')
    .replace(/\[\[(\d+)\]\]\([^)]+\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#>*_`~-]/g, ' ');
  const words = stripped
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2 && /\p{L}/u.test(w));
  return words.length;
}

const BANNED_SLOP_PATTERNS: ReadonlyArray<{ label: string; regex: RegExp }> = [
  { label: 'delve', regex: /\bdelve(?:s|d|ing)?\b/i },
  { label: 'leverage', regex: /\bleverag(?:e|es|ed|ing)\b/i },
  { label: 'unleash', regex: /\bunleash(?:es|ed|ing)?\b/i },
  { label: 'revolutionize', regex: /\brevolutioniz(?:e|es|ed|ing)\b/i },
  { label: 'seamless', regex: /\bseamless(?:ly)?\b/i },
  { label: 'robust', regex: /\brobust(?:ness)?\b/i },
  { label: 'synergy', regex: /\bsynerg(?:y|ies|istic)\b/i },
  { label: 'elevate', regex: /\belevat(?:e|es|ed|ing)\b/i },
  { label: 'empower', regex: /\bempower(?:s|ed|ing)?\b/i },
  { label: 'transformative', regex: /\btransformative\b/i },
  { label: 'best-in-class', regex: /\bbest-in-class\b/i },
  { label: 'cutting-edge', regex: /\bcutting-edge\b/i },
  { label: 'in conclusion', regex: /\bin conclusion\b/i },
  { label: 'it is important to note', regex: /\bit is important to note\b/i },
];

export function sanitizeAntiSlopText(input: string): string {
  return input
    .replace(/\bdelve(?:s|d|ing)?\b/gi, 'examine')
    .replace(/\bleverag(?:e|es|ed|ing)\b/gi, 'utilize')
    .replace(/\bunleash(?:es|ed|ing)?\b/gi, 'deploy')
    .replace(/\brevolutioniz(?:e|es|ed|ing)\b/gi, 'modernize')
    .replace(/\bseamlessly\b/gi, 'deterministically')
    .replace(/\bseamless\b/gi, 'deterministic')
    .replace(/\brobust(?:ness)?\b/gi, 'resilient')
    .replace(/\bsynerg(?:y|ies|istic)\b/gi, 'coordination')
    .replace(/\belevat(?:e|es|ed|ing)\b/gi, 'advance')
    .replace(/\bempower(?:s|ed|ing)?\b/gi, 'enable')
    .replace(/\btransformative\b/gi, 'architectural')
    .replace(/\bbest-in-class\b/gi, 'production-grade')
    .replace(/\bcutting-edge\b/gi, 'modern')
    .replace(/\bin conclusion\b/gi, 'in summary')
    .replace(/\bit is important to note\b/gi, 'notably');
}

export function auditAntiSlopVocabulary(markdown: string): string[] {
  const withoutCode = prose(markdown);
  const matches: string[] = [];
  for (const item of BANNED_SLOP_PATTERNS) {
    if (item.regex.test(withoutCode)) {
      matches.push(item.label);
    }
  }
  return matches;
}

function sha256Hex(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}

function httpsUrl(value: unknown) {
  if (!present(value) || !/^https:\/\/[^/\\]/i.test(value) ||
      /[\s\\\u0000-\u001f\u007f]/.test(value) || !URL.canParse(value)) return false;
  const url = new URL(value);
  return url.protocol === 'https:' && !url.username && !url.password;
}
function imageUrl(value: string): boolean {
  if (httpsUrl(value)) return true;
  return /^\/(?!\/)/.test(value) && !/[\s\\\u0000-\u001f\u007f]/.test(value);
}

function validDate(value: unknown): value is string {
  return (
    present(value) &&
    /^\d{4}-\d{2}-\d{2}(?:T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d))?$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value.slice(0, 10)).toISOString().slice(0, 10) === value.slice(0, 10)
  );
}
export interface EditorialScope {
  readonly repository: string;
  readonly host: string;
  readonly slug: string;
  readonly issueId: string;
  readonly revisionId: string;
}

interface Decision extends EditorialScope {
  readonly approvalId: string;
  readonly documentSha256: string;
}

// Only the site owner can supply these reads. The owner must resolve the current grant,
// native decision and durable release independently of the article being rendered.
export interface PublishedBlogSource {
  scope(repo: string, host: string): EditorialScope;
  approval(scope: EditorialScope): Decision & { readonly status: 'approved' };
  receipt(scope: EditorialScope): Decision & {
    readonly status: 'published';
    readonly plateSha256: string;
  };
  revision(scope: EditorialScope): { readonly documentJson: string; readonly plateJson: string };
}

function present(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function assertScope(scope: EditorialScope, actual: EditorialScope): void {
  for (const key of ['repository', 'host', 'slug', 'issueId', 'revisionId'] as const) {
    if (!present(scope[key]) || scope[key] !== actual[key]) throw Error('Editorial scope mismatch: ' + key);
  }
}

function verifiedJson(text: string, digest: string): unknown {
  if (!present(text) || sha256Hex(text) !== digest) throw Error('Published artifact digest mismatch');
  return JSON.parse(text);
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validGeometry(value: Record<string, unknown>): boolean {
  return [value.width, value.height].every(
    dimension => dimension === undefined || (Number.isSafeInteger(dimension) && Number(dimension) > 0),
  );
}

function checkDocument(value: unknown, scope: EditorialScope): asserts value is CanonicalBlogPostDocument {
  if (
    !record(value) ||
    value.schemaVersion !== 1 ||
    value.status !== 'published' ||
    value.slug !== scope.slug ||
    value.publishedRevisionId !== scope.revisionId ||
    ![
      value.title,
      value.body,
      value.author,
      value.description,
      value.keyphrase,
      value.desk,
      value.date,
      value.dateModified,
    ].every(present) ||
    !present(value.difficulty) ||
    !['beginner', 'intermediate', 'advanced'].includes(value.difficulty) ||
    !present(value.format) ||
    !['guide', 'deep-dive', 'reference'].includes(value.format) ||
    !Array.isArray(value.tags) ||
    !value.tags.every(present) ||
    !Array.isArray(value.platforms) ||
    !value.platforms.every(present) ||
    !record(value.heroImage) ||
    !validGeometry(value.heroImage) ||
    !present(value.heroImage.src) ||
    !imageUrl(value.heroImage.src) ||
    !present(value.heroImage.alt) ||
    !record(value.evidence) ||
    !present(value.evidence.kind) ||
    !['hands-on', 'researched'].includes(value.evidence.kind) ||
    ![value.evidence.summary, value.evidence.date, value.evidence.environment, value.evidence.limitations].every(
      present,
    ) ||
    !Array.isArray(value.figures) ||
    new Set(value.figures.map(item => item?.id)).size !== value.figures.length ||
    !value.figures.every((f) => record(f) && validGeometry(f) && [f.id, f.svg, f.alt, f.caption].every(present)) ||
    !Array.isArray(value.widgets) ||
    new Set(value.widgets.map(item => item?.id)).size !== value.widgets.length ||
    !value.widgets.every((w) => record(w) && present(w.id) && present(w.type) && 'data' in w) ||
    !Array.isArray(value.faq) ||
    !value.faq.every((f) => record(f) && present(f.q) && present(f.a))
  ) {
    throw Error('Invalid published article');
  }
  if (
    !validDate(value.date) ||
    !validDate(value.dateModified) ||
    Date.parse(value.dateModified) < Date.parse(value.date) ||
    !validDate(value.evidence.date) ||
    (value.previousPublishedRevisionId !== undefined &&
      (!present(value.previousPublishedRevisionId) || value.previousPublishedRevisionId === scope.revisionId))
  )
    throw Error('Invalid revision history');
  if (
    value.bibliography !== undefined &&
    (!Array.isArray(value.bibliography) ||
      new Set(value.bibliography.map(item => item?.number)).size !== value.bibliography.length ||
      !value.bibliography.every(
        (item) =>
          record(item) &&
          Number.isSafeInteger(item.number) &&
          Number(item.number) > 0 &&
          [
            item.sourceId,
            item.title,
            item.canonicalUrl,
            item.publisher,
            item.authorityTier,
            item.retrievedAt,
            item.r2SnapshotKey,
            item.sectionLocator,
            item.excerptOrParaphrase,
            item.claimId,
            item.claimStatement,
          ].every(present) &&
          httpsUrl(item.canonicalUrl) &&
          validDate(item.retrievedAt) &&
          present(item.authorityTier) &&
          [
            'primary_specification',
            'peer_reviewed_research',
            'official_vendor_docs',
            'empirical_benchmark',
            'industry_analysis',
          ].includes(item.authorityTier) &&
          present(item.contentSha256) &&
          /^[a-f0-9]{64}$/.test(item.contentSha256) &&
          Array.isArray(item.backlinkIds) &&
          item.backlinkIds.every(present),
      ))
  )
    throw Error('Invalid source record');
  if (value.workflowLedger !== undefined) {
    const ledger = value.workflowLedger;
    if (
      !record(ledger) ||
      !record(ledger.stage6VisualPlan) ||
      !record(ledger.stage8ReleaseGateAndReview) ||
      ![ledger.stage6VisualPlan.totalVisualPlacements, ledger.stage8ReleaseGateAndReview.checksPassed].every(
        (n) => Number.isSafeInteger(n) && Number(n) >= 0,
      )
    )
      throw Error('Invalid editorial ledger');
  }
}

function plateElement(value: unknown): boolean {
  return record(value) && !('text' in value) && Array.isArray(value.children) &&
    value.children.length > 0 && value.children.every((child:unknown) =>
      record(child) && ('text' in child ? typeof child.text === 'string' && !('children' in child) : plateElement(child)));
}

export function buildCanonicalPostDocument(meta: RepoMetadata, source?: PublishedBlogSource | string) {
  if (!source || typeof source === 'string') {
    throw Error("Metadata cannot authorize publication. Use the project's published revision reader.");
  }
  const scope = Object.freeze({ ...source.scope(meta.repo, meta.domain) });
  assertScope(scope, { ...scope, repository: meta.repo, host: meta.domain });
  if (
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(scope.slug) ||
    scope.host.length > 253 || scope.host.split('.').some(label=>!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) ||
    new URL('https://' + scope.host).hostname !== scope.host
  ) {
    throw Error('Invalid canonical host or slug');
  }
  const approval = Object.freeze({ ...source.approval(scope) });
  const receipt = Object.freeze({ ...source.receipt(scope) });
  assertScope(scope, approval);
  assertScope(scope, receipt);
  if (
    approval.status !== 'approved' ||
    receipt.status !== 'published' ||
    !present(approval.approvalId) ||
    approval.approvalId !== receipt.approvalId ||
    approval.documentSha256 !== receipt.documentSha256
  )
    throw Error('Unconfirmed release decision');
  const { documentJson, plateJson } = source.revision(scope);
  const document = verifiedJson(documentJson, receipt.documentSha256);
  const plate = verifiedJson(plateJson, receipt.plateSha256);
  checkDocument(document, scope);
  if (
    !record(plate) ||
    plate.slug !== scope.slug ||
    plate.revisionId !== scope.revisionId ||
    plate.title !== document.title ||
    !Array.isArray(plate.value) ||
    !plate.value.length ||
    !plate.value.every(plateElement) ||
    plate.blockCount !== plate.value.length
  )
    throw Error('Invalid Plate revision');
  return { document, substantiveWords: computeSubstantiveWords(document.body), plateValue: plate.value };
}

// Owner modules can expose this synchronous interface to an existing catalog reader.
export function createPublishedBlogReader(source: PublishedBlogSource) {
  return {
    inferRepoMetadata,
    CURATED_TOPICS,
    buildCanonicalPostDocument: (meta: RepoMetadata) => buildCanonicalPostDocument(meta, source),
  };
}

export function buildBibliographySources(meta: RepoMetadata, slug: string, source?: PublishedBlogSource) {
  const { document } = buildCanonicalPostDocument(meta, source);
  if (document.slug !== slug || !document.bibliography) throw Error('No bibliography for this revision');
  return document.bibliography;
}

export function buildEditorialWorkflowLedger(opts: { meta: RepoMetadata; slug: string; source?: PublishedBlogSource }) {
  const { document } = buildCanonicalPostDocument(opts.meta, opts.source);
  if (document.slug !== opts.slug || !document.workflowLedger) throw Error('No ledger for this revision');
  return document.workflowLedger;
}

// Loading the optional workspace renderer must never be a prerequisite for CLI refusal.
type Renderer = (...args: unknown[]) => string;
function theme() {
  const base = path.join(repositoriesRoot(), 'theme.tools', 'packages', 'blog');
  const built = fs.lstatSync(path.join(base, 'dist', 'site.js'), { throwIfNoEntry: false }) !== undefined;
  const requireBlog = createRequire(path.join(base, 'package.json'));
  const entries = {
    cms: () => built ? requireBlog('./dist/cms.js') : requireBlog('./src/cms.ts'),
    markdown: () => built ? requireBlog('./dist/markdown.js') : requireBlog('./src/markdown.ts'),
    media: () => built ? requireBlog('./dist/media.js') : requireBlog('./src/media.ts'),
    'related-posts': () => built ? requireBlog('./dist/related-posts.js') : requireBlog('./src/related-posts.ts'),
    schema: () => built ? requireBlog('./dist/schema.js') : requireBlog('./src/schema.ts'),
    site: () => built ? requireBlog('./dist/site.js') : requireBlog('./src/site.ts'),
    widgets: () => built ? requireBlog('./dist/widgets.js') : requireBlog('./src/widgets.ts'),
  };
  function load(name: keyof typeof entries): unknown {
    const file = built ? `dist/${name}.js` : `src/${name}.ts`;
    let renderer: unknown;
    try {
      // Node can resolve a directory index even when the requested path ends in .js.
      if (!fs.statSync(path.join(base, file)).isFile()) throw Error('Expected a regular file');
      renderer = entries[name]();
    } catch (cause) {
      throw new Error(`Cannot load blog renderer ${file}`, { cause });
    }
    if (name === 'site' && typeof (renderer as { escapeHtml?: unknown } | null)?.escapeHtml !== 'function')
      throw new Error(`Invalid blog renderer ${file} export escapeHtml`);
    return renderer;
  }
  return {
    get blogCms() {
      return load('cms') as { CMS_CSS: string; renderAddAffordance: Renderer; renderEditAffordance: Renderer };
    },
    get blogMarkdown() {
      return load('markdown') as {
        extractHeadings: (body: string) => readonly unknown[];
        readingMinutes: (body: string) => number;
        renderMarkdown: Renderer;
      };
    },
    get blogMedia() {
      return load('media') as {
        MEDIA_CSS: string;
        isMediaWidgetType: (name: string) => boolean;
        renderMedia: Renderer;
      };
    },
    get blogRelated() {
      return load('related-posts') as { renderRelatedPosts: Renderer };
    },
    get blogSchema() {
      return load('schema') as {
        buildUnifiedBlogGraphSchema: (options: unknown) => unknown;
        renderBlogJsonLd: Renderer;
      };
    },
    get blogSite() {
      return load('site') as {
        SITE_CSS: string;
        escapeHtml: Renderer;
        renderArticle: Renderer;
        renderBackToTop: Renderer;
        renderBookmarkButton: Renderer;
        renderBreadcrumb: Renderer;
        renderEvidenceBadge: Renderer;
        renderPageHeader: Renderer;
        renderPostGrid: Renderer;
        renderReadingProgress: Renderer;
        renderShareRow: Renderer;
        renderSiteFooter: Renderer;
        renderSiteNav: Renderer;
        renderSkipLink: Renderer;
        renderTableOfContents: Renderer;
        renderTagList: Renderer;
      };
    },
    get blogWidgets() {
      return load('widgets') as { WIDGET_CSS: string; renderWidget: Renderer };
    },
  };
}
export function renderBibliographyWidgetHtml(sources: readonly CanonicalCitationSource[]): string {
  if (sources.some((item) => !httpsUrl(item.canonicalUrl))) throw Error('Invalid citation URL');
  const numbers = sources.map(item => item.number);
  if (!numbers.every(n => Number.isSafeInteger(n) && n > 0) || new Set(numbers).size !== numbers.length)
    throw Error('Invalid citation number');
  const { blogSite } = theme();
  const esc = blogSite.escapeHtml;
  const items = sources
    .map(
      (s) => `<li id="bib-source-${s.number}" class="tt-bib__item">
      <div class="tt-bib__head">
        <span class="tt-bib__num">[${s.number}]</span>
        <a class="tt-bib__title" href="${esc(s.canonicalUrl)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a>
        <span class="tt-bib__tier">${esc(s.authorityTier.replace(/_/g, ' '))}</span>
      </div>
      <p class="tt-bib__excerpt">${esc(s.excerptOrParaphrase)}</p>
      <div class="tt-bib__meta">
        <span>Publisher: ${esc(s.publisher)}</span> ·
        <span>Locator: ${esc(s.sectionLocator)}</span> ·
        <span>SHA-256: <code>${esc(s.contentSha256.slice(0, 16))}…</code></span> ·
        <span>Retrieved: ${esc(s.retrievedAt.slice(0, 10))}</span> ·
        ${s.backlinkIds.map((id) => `<a class="tt-bib__back" href="#${esc(id)}" aria-label="Jump back to citation ${s.number} in article text">↩ Back to claim</a>`).join(' ')}
      </div>
    </li>`,
    )
    .join('\n');

  return `<section class="tt-widget tt-bibliography" id="bibliography" data-testid="bibliography-widget" aria-labelledby="bibliography-heading">
  <h2 id="bibliography-heading">Sources and citations</h2>

  <ol class="tt-bib__list">${items}</ol>
</section>`;
}
const TT_THEME_OVERRIDE_CSS = `
.tt-article .body .fig img{display:block;width:100%;height:auto}
.tt-widget{
  --tt-bg:#0a0e17;--tt-bg-raised:#12182a;--tt-border:var(--tt-line);
  --tt-accent:var(--tt-cyan);--tt-accent-2:var(--tt-cyan-deep);
  --tt-fg:var(--tt-text);--tt-fg-muted:var(--tt-muted);
}
.tt-widget.tt-featured,.tt-widget.tt-gallery,.tt-widget.tt-video-browser{
  --tt-media-bg:#0a0e17;--tt-media-bg-raised:#12182a;--tt-media-border:var(--tt-line);
  --tt-media-fg:var(--tt-text);--tt-media-fg-muted:var(--tt-muted);
  --tt-media-accent:var(--tt-cyan);--tt-media-accent-2:var(--tt-cyan-deep);
}
.tt-cite{font:600 .75em/1 var(--tt-font-mono,'JetBrains Mono',monospace);margin:0 .12rem}
.tt-cite a{color:var(--tt-cyan,#00E5FF);text-decoration:none}
.tt-cite a:hover{text-decoration:underline}
.tt-chart-table{margin:.65rem 0 0;padding:.55rem .8rem;border:1px solid var(--tt-line,rgba(0,229,255,.18));border-radius:.5rem;background:rgba(0,229,255,.03);font:.82rem/1.45 var(--tt-font-mono,'JetBrains Mono',monospace)}
.tt-chart-table summary{cursor:pointer;color:var(--tt-cyan,#00E5FF);font-weight:600}
.tt-chart-table table{width:100%;border-collapse:collapse;margin-top:.5rem}
.tt-chart-table th,.tt-chart-table td{text-align:left;padding:.35rem .5rem;border-bottom:1px solid var(--tt-line,rgba(0,229,255,.14))}
.tt-bibliography{margin:2.25rem 0 1.5rem;padding:1.25rem 1.35rem;border:1px solid var(--tt-line,rgba(0,229,255,.22));border-radius:.75rem;background:var(--tt-bg,#0a0e17)}
.tt-bibliography h2{margin:0 0 .45rem;font:700 1.25rem/1.3 'Space Grotesk',system-ui,sans-serif}
.tt-bib__lead{margin:0 0 1rem;font:.88rem/1.55 system-ui,sans-serif;color:var(--tt-muted,#90a4b3)}
.tt-bib__list{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:.85rem}
.tt-bib__item{padding:.75rem .9rem;border:1px solid var(--tt-line,rgba(0,229,255,.15));border-radius:.55rem;background:var(--tt-bg-raised,#12182a)}
.tt-bib__head{display:flex;align-items:baseline;gap:.55rem;flex-wrap:wrap}
.tt-bib__num{font:700 .82rem/1 'JetBrains Mono',monospace;color:var(--tt-cyan,#00E5FF)}
.tt-bib__title{font:600 .95rem/1.35 'Space Grotesk',system-ui,sans-serif;color:var(--tt-text,#e8f2f7);text-decoration:none}
.tt-bib__title:hover{color:var(--tt-cyan,#00E5FF);text-decoration:underline}
.tt-bib__tier{font:600 .68rem/1 'JetBrains Mono',monospace;text-transform:uppercase;letter-spacing:.06em;padding:.18rem .4rem;border-radius:.3rem;background:rgba(0,229,255,.1);color:var(--tt-cyan,#00E5FF);margin-left:auto}
.tt-bib__excerpt{margin:.4rem 0;font:.86rem/1.5 system-ui,sans-serif;color:var(--tt-text,#d4dee6)}
.tt-bib__meta{font:.75rem/1.45 'JetBrains Mono',monospace;color:var(--tt-muted,#90a4b3)}
.tt-bib__back{color:var(--tt-cyan,#00E5FF);text-decoration:none;font-weight:600}
:root[data-theme="light"] .tt-widget{--tt-bg:#ffffff;--tt-bg-raised:#eef3f9;}
:root[data-theme="light"] .tt-widget.tt-featured,:root[data-theme="light"] .tt-widget.tt-gallery,:root[data-theme="light"] .tt-widget.tt-video-browser{--tt-media-bg:#ffffff;--tt-media-bg-raised:#eef3f9;}
`;

const PLATE_EDITOR_SHELL_CSS = `
.dm-ed{max-width:60rem;margin:2rem auto;padding:0 1.25rem;color:var(--tt-text,#e9ecf5)}
.dm-ed__bar{display:flex;align-items:center;gap:.85rem;flex-wrap:wrap;padding:.75rem 1rem;margin:0 0 1.25rem;border:1px solid var(--tt-line,rgba(0,229,255,.2));border-radius:.65rem;background:#0a0e17}
.dm-ed__back{display:inline-flex;align-items:center;gap:.4rem;font:.8rem/1 'JetBrains Mono',monospace;color:var(--tt-muted,#9aa3b8);text-decoration:none;transition:color .18s ease}
.dm-ed__back:hover{color:var(--tt-cyan,#00E5FF)}
.dm-ed__slug{font:.8rem/1 'JetBrains Mono',monospace;color:var(--tt-cyan,#00E5FF)}
.dm-ed__status{font:.78rem/1.4 'JetBrains Mono',monospace;color:var(--tt-muted,#9aa3b8);margin-left:auto}
.dm-ed__save{display:inline-flex;align-items:center;justify-content:center;min-height:2.2rem;padding:.45rem .95rem;font:600 .82rem/1 'JetBrains Mono',monospace;color:#060610;background:var(--tt-cyan,#00E5FF);border:0;border-radius:.45rem;cursor:pointer}
.dm-ed__save:hover{filter:brightness(1.08)}
.dm-ed__title{width:100%;box-sizing:border-box;padding:.75rem .95rem;margin:0 0 1.25rem;font:700 1.35rem/1.25 'Space Grotesk',system-ui,sans-serif;color:#ffffff;background:#0a0e17;border:1px solid var(--tt-line,rgba(0,229,255,.22));border-radius:.55rem}
.dm-ed__content{display:flex;flex-direction:column;gap:1rem}
.dm-ed__block{border:1px solid var(--tt-line,rgba(0,229,255,.18));border-radius:.6rem;padding:.9rem 1rem;background:#0a0e17;margin:0 0 .85rem}
.dm-ed__block--void{background:rgba(0,229,255,.04);border-style:dashed}
.dm-ed__tag{display:inline-block;font:600 .68rem/1 'JetBrains Mono',monospace;text-transform:uppercase;letter-spacing:.08em;color:var(--tt-cyan,#00E5FF);margin:0 0 .55rem;padding:.2rem .45rem;border-radius:.3rem;background:rgba(0,229,255,.1)}
.dm-ed__tag--lock{color:var(--tt-muted,#9aa3b8);background:rgba(144,164,179,.12)}
.dm-ed__ta{width:100%;box-sizing:border-box;padding:.65rem .8rem;font:.92rem/1.6 'JetBrains Mono',monospace;color:var(--tt-text,#e8f2f7);background:#060610;border:1px solid var(--tt-line,rgba(0,229,255,.16));border-radius:.45rem;resize:vertical}
.dm-ed__voidtitle{font:600 .95rem/1.35 'Space Grotesk',system-ui,sans-serif;color:#ffffff;margin:0 0 .25rem}
.dm-ed__voidnote{font:.78rem/1.45 system-ui,sans-serif;color:var(--tt-muted,#90a4b3);margin:0}
`;

export function renderCanonicalLayout(
  opts: {
    host: string;
    title: string;
    description: string;
    canonical: string;
    ogType?: string;
    ogImage?: string;
    ogImageAlt?: string;
    ogImageWidth?: number;
    ogImageHeight?: number;
    publishedTime?: string;
    modifiedTime?: string;
    author?: string;
    jsonLdHtml?: string;
    noindex?: boolean;
  },
  bodyHtml: string,
): string {
  const { blogCms, blogMedia, blogSite, blogWidgets } = theme();
  const esc = blogSite.escapeHtml;
  const dimensions = [
    ['width', opts.ogImageWidth],
    ['height', opts.ogImageHeight],
  ].map(([key, pixels]) => typeof pixels === 'number' && Number.isSafeInteger(pixels) && pixels > 0
    ? `<meta property="og:image:${key}" content="${pixels}">\n`
    : '').join('');
  const nav = blogSite.renderSiteNav({
    brand: opts.host,
    brandHref: '/',
    themeToggle: true,
    links: [
      { label: 'Articles', href: '/blog' },
      { label: 'RSS', href: '/blog/feed.xml' },
    ],
  });
  const footer = blogSite.renderSiteFooter({
    note: `© 2026 ${opts.host} — Powered by @theme.tools/blog & PlateJS editorial engine.`,
    links: [
      { label: 'Home', href: '/' },
      { label: 'Articles', href: '/blog' },
      { label: 'RSS Feed', href: '/blog/feed.xml' },
      { label: 'JSON Feed', href: '/blog/feed.json' },
      { label: 'Post Index JSON', href: '/blog/index.json' },
    ],
  });

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(opts.title)}</title>
<meta name="description" content="${esc(opts.description)}">
<link rel="canonical" href="${esc(opts.canonical)}">
<meta name="robots" content="${opts.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1'}">
<link rel="alternate" type="application/rss+xml" title="${esc(opts.host)} — articles" href="/blog/feed.xml">
<link rel="alternate" type="application/feed+json" title="${esc(opts.host)} — JSON Feed" href="/blog/feed.json">
<meta name="theme-color" content="#060610">
<meta name="color-scheme" content="dark light">
${opts.author ? `<meta name="author" content="${esc(opts.author)}">` : ''}
<meta property="og:type" content="${esc(opts.ogType ?? 'website')}">
<meta property="og:title" content="${esc(opts.title)}">
<meta property="og:description" content="${esc(opts.description)}">
<meta property="og:url" content="${esc(opts.canonical)}">
<meta property="og:site_name" content="${esc(opts.host)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(opts.title)}">
<meta name="twitter:description" content="${esc(opts.description)}">
${opts.ogImage ? `<meta property="og:image" content="${esc(opts.ogImage)}">\n${dimensions}<meta property="og:image:alt" content="${esc(opts.ogImageAlt ?? opts.title)}">\n<meta name="twitter:image" content="${esc(opts.ogImage)}">\n<meta name="twitter:image:alt" content="${esc(opts.ogImageAlt ?? opts.title)}">` : ''}
${opts.publishedTime ? `<meta property="article:published_time" content="${esc(opts.publishedTime)}">` : ''}
${opts.modifiedTime ? `<meta property="article:modified_time" content="${esc(opts.modifiedTime)}">` : ''}
<style>${blogSite.SITE_CSS}
${blogWidgets.WIDGET_CSS}
${blogMedia.MEDIA_CSS}
${blogCms.CMS_CSS}
${TT_THEME_OVERRIDE_CSS}</style>
${opts.jsonLdHtml ?? ''}
</head>
<body>
${blogSite.renderSkipLink()}
${nav}
<main id="tt-main" tabindex="-1">${bodyHtml}</main>
${footer}
<script src="/blog/assets/nav-menu.js" defer></script>
<script src="/blog/assets/video-browser.js" defer></script>
<script src="/blog/assets/bookmark.js" defer></script>
<script src="/blog/assets/theme.js" defer></script>
<script src="/blog/assets/code-copy.js" defer></script>
<script src="/blog/assets/lightbox.js" defer></script>
</body>
</html>`;
}

// Both page types embed JSON in HTML script data. Keep literal tag delimiters out of it.
function jsonLd(graph: unknown): string {
  const data = JSON.stringify(graph).replaceAll('<', '\\u003c');
  return `<script type="application/ld+json">${data}</script>`;
}

// Image mode isolates the figure from the page DOM. Standalone SVG needs its XML namespace.
function figureImage(fig: CanonicalBlogFigure, escape: (text: string) => string): string {
  const xml = fig.svg.replace(
    /^(\s*(?:<\?xml\s[^?]*\?>\s*)?<svg)(?=[\s/>])(?![^>]*\sxmlns\s*=)/,
    '$1 xmlns="http://www.w3.org/2000/svg"',
  );
  const src = 'data:image/svg+xml;base64,' + Buffer.from(xml, 'utf8').toString('base64');
  const dimensions = (['width', 'height'] as const).map(key => {
    const pixels = fig[key];
    return pixels !== undefined && Number.isSafeInteger(pixels) && pixels > 0 ? ` ${key}="${pixels}"` : '';
  }).join('');
  return `<img src="${src}" alt="${escape(fig.alt)}"${dimensions}>`;
}

export function renderCanonicalBlogIndexPage(posts: readonly CanonicalBlogPostDocument[], host: string): string {
  if (posts.some(item => !imageUrl(item.heroImage.src))) throw Error('Invalid article image URL');
  const { blogCms, blogMarkdown, blogSite } = theme();
  const header = blogSite.renderPageHeader({
    kicker: 'Articles',
    title: `The ${host} magazine`,
    lede: `Deep-dives, architecture guides, and field notes for ${host}.`,
  });
  const addBar = blogCms.renderAddAffordance({
    editorEnabled: false,
    adminBase: '/blog/admin',
    href: '/blog/new',
    label: 'Add Blog Post',
  });
  const grid = blogSite.renderPostGrid({
    posts: posts.map((p) => ({
      title: p.title,
      description: p.description,
      href: `/blog/${p.slug}`,
      tag: p.tags[0] ?? p.desk,
      meta: `${p.date} · ${blogMarkdown.readingMinutes(p.body)} min read`,
      image: p.heroImage,
    })),
  });
  const collectionSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `Articles — ${host}`,
    url: `https://${host}/blog`,
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: posts.map((p, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: `https://${host}/blog/${p.slug}`,
        name: p.title,
      })),
    },
  };

  return renderCanonicalLayout(
    {
      host,
      title: `Articles — ${host} magazine`,
      description: `Deep-dives, architecture guides, and field notes for ${host}.`,
      canonical: `https://${host}/blog`,
      jsonLdHtml: jsonLd(collectionSchema),
    },
    `${header}<section class="tt-band" style="border-top:none;padding-top:24px">${addBar}<h2 class="tt-sr-only">Latest articles</h2>${grid}</section>`,
  );
}

export function renderCanonicalBlogPostPage(
  post: CanonicalBlogPostDocument,
  host: string,
  allPosts: readonly CanonicalBlogPostDocument[] = [post],
): string {
  const siblings = allPosts.filter(p => p.slug !== post.slug && p.desk === post.desk);
  if (!imageUrl(post.heroImage.src) || siblings.some(item => !imageUrl(item.heroImage.src)))
    throw Error('Invalid article image URL');
  const { blogCms, blogMarkdown, blogMedia, blogRelated, blogSchema, blogSite, blogWidgets } = theme();
  const esc = blogSite.escapeHtml;
  let bodyHtml = blogMarkdown.renderMarkdown(post.body);

  for (const fig of post.figures) {
    bodyHtml = bodyHtml.replace(
      `<p>{{figure:${fig.id}}}</p>`,
      () => `<figure class="fig" data-figure-id="${esc(fig.id)}" data-application-code="${esc(fig.applicationCode ?? 'E03')}">${figureImage(fig, esc)}<figcaption>${esc(fig.caption)}</figcaption></figure>`,
    );
  }
  for (const w of post.widgets) {
    const rendered = blogMedia.isMediaWidgetType(w.type)
      ? blogMedia.renderMedia(w.type, w.data)
      : blogWidgets.renderWidget(w.type, w.data);
    bodyHtml = bodyHtml.replace(`<p>{{widget:${w.id}}}</p>`, () => rendered);
  }

  const headings = [
    ...blogMarkdown.extractHeadings(post.body),
    ...(post.faq.length > 0 ? [{ level: 2 as const, text: 'Frequently asked questions', id: 'faq' }] : []),
    ...(post.bibliography && post.bibliography.length > 0
      ? [{ level: 2 as const, text: 'Sources and citations', id: 'bibliography-heading' }]
      : []),
  ];
  const toc = blogSite.renderTableOfContents({ headings });
  if (toc) {
    bodyHtml = `${toc}\n${bodyHtml}`;
  }

  const faqHtml =
    post.faq.length > 0
      ? `<h2 id="faq">Frequently asked questions</h2>\n${post.faq
          .map((f) => `<h3>${esc(f.q)}</h3>\n<p>${esc(f.a)}</p>`)
          .join('\n')}`
      : '';

  const bibliographyHtml =
    post.bibliography && post.bibliography.length > 0 ? renderBibliographyWidgetHtml(post.bibliography) : '';

  const crumb = blogSite.renderBreadcrumb({
    items: [{ label: 'Home', href: '/' }, { label: 'Articles', href: '/blog' }, { label: post.title }],
  });
  const canonicalUrl = `https://${host}/blog/${post.slug}`;
  const share = blogSite.renderShareRow({ url: canonicalUrl, title: post.title });
  const related = blogRelated.renderRelatedPosts({
    posts: siblings.map((p) => ({
      slug: p.slug,
      title: p.title,
      href: `/blog/${p.slug}`,
      cover: p.heroImage,
      readingTimeMinutes: blogMarkdown.readingMinutes(p.body),
    })),
    currentSlug: post.slug,
    desk: post.desk,
    limit: 3,
  });

  const inner = `${crumb}
    <h1>${esc(post.title)}</h1>
    <p class="dek">${esc(post.description)}</p>
    <div class="meta">By ${esc(post.author)} · ${esc(post.date)} · ${blogMarkdown.readingMinutes(post.body)} min read</div>
    ${blogSite.renderTagList({ tags: post.tags, label: 'Tags' })}
    <div style="margin:18px 0 0;display:flex;gap:.6rem;align-items:center;flex-wrap:wrap">${blogSite.renderBookmarkButton(
      {
        id: post.slug,
        title: post.title,
        url: `/blog/${post.slug}`,
      },
    )}${blogCms.renderEditAffordance({
      editorEnabled: false,
      slug: post.slug,
      adminBase: '/blog/admin',
      href: `/blog/${post.slug}/edit`,
      label: 'Edit Post',
    })}</div>
    ${blogSite.renderEvidenceBadge(post.evidence)}
    <!-- article-body:start --><div class="body">${bodyHtml}
${faqHtml}
${bibliographyHtml}</div><!-- article-body:end -->
    ${related}
    ${share}
    <p style="margin-top:36px"><a class="tt-back" href="/blog">← Back to all articles</a></p>`;

  const heroUrl = new URL(post.heroImage.src, canonicalUrl).href;
  const schemaGraph = blogSchema.buildUnifiedBlogGraphSchema({
    headline: post.title,
    description: post.description,
    canonicalUrl,
    heroImageUrl: heroUrl,
    keywords: post.tags,
    citations: post.bibliography?.map(source => source.canonicalUrl),
    datePublished: post.date,
    dateModified: post.dateModified,
    author: { name: post.author },
    publisherName: host,
    isTechArticle: false,
    articleSection: post.desk,
    breadcrumbs: [
      { name: 'Home', url: `https://${host}/` },
      { name: 'Articles', url: `https://${host}/blog` },
      { name: post.title, url: canonicalUrl },
    ],
    faqs: post.faq.map((f) => ({ question: f.q, answer: f.a })),
  });
  // Older @theme.tools/blog releases hardcode 1200 × 630 on the article image.
  // Do not alter images associated with the author or publisher.
  if (record(schemaGraph) && Array.isArray(schemaGraph['@graph'])) {
    for (const node of schemaGraph['@graph']) {
      if (!record(node) || node['@type'] !== 'BlogPosting' ||
          !record(node.image) || node.image.url !== heroUrl) continue;
      for (const field of ['width', 'height'] as const) {
        const pixels = post.heroImage[field];
        if (pixels === undefined) delete node.image[field];
        else node.image[field] = pixels;
      }
    }
  }
  const jsonLdHtml = jsonLd(schemaGraph);

  return renderCanonicalLayout(
    {
      host,
      title: post.title,
      description: post.description,
      canonical: canonicalUrl,
      ogType: 'article',
      ogImage: heroUrl,
      ogImageWidth: post.heroImage.width,
      ogImageHeight: post.heroImage.height,
      ogImageAlt: post.heroImage.alt,
      publishedTime: post.date,
      modifiedTime: post.dateModified,
      author: post.author,
      jsonLdHtml,
    },
    `${blogSite.renderReadingProgress()}${blogSite.renderArticle(inner)}${blogSite.renderBackToTop()}`,
  );
}

export function renderCanonicalPlateEditorShellPage(opts: {
  host: string;
  slug: string;
  title: string;
  isNew?: boolean;
}): string {
  const { blogSite } = theme();
  const esc = blogSite.escapeHtml;
  const heading = opts.isNew ? 'New blog post' : `Edit in PlateJS: ${esc(opts.title)}`;
  const body = `<section class="dm-ed">
  <style>${PLATE_EDITOR_SHELL_CSS}</style>
  <a class="dm-ed__back" href="${opts.isNew ? '/blog' : '/blog/' + esc(opts.slug)}">← Back to ${opts.isNew ? 'articles' : 'article'}</a>
  <h1>${heading}</h1>
  <div id="dm-editor" data-slug="${esc(opts.slug)}" data-new="${opts.isNew ? '1' : ''}" data-api="/blog/api"></div>
  <p id="dm-status" role="status" aria-live="polite" class="dm-ed__status">Loading PlateJS editor…</p>
  <noscript><p class="dm-ed__noscript">The PlateJS blog editor requires JavaScript. Enable JavaScript to edit this post.</p></noscript>
</section>
<script type="module" src="/blog/editor.js" defer></script>`;

  return renderCanonicalLayout(
    {
      host: opts.host,
      title: `${opts.isNew ? 'New post' : 'Edit · ' + opts.title} — ${opts.host}`,
      description: `PlateJS block editor for ${opts.title} on ${opts.host}.`,
      canonical: `https://${opts.host}/blog/${opts.isNew ? 'new' : opts.slug + '/edit'}`,
      noindex: true,
    },
    body,
  );
}

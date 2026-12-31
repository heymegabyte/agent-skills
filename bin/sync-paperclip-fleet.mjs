#!/usr/bin/env node
// Offline by default. See reference/fleet-sync.md for the native owner contract.
import { projectProductInstructions, validateProductTargets } from './lib/product-instructions.mjs';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isAbsolute, sep } from 'node:path';
import { isDeepStrictEqual, parseArgs } from 'node:util';
import { registerPluginModules } from './lib/plugin-typescript.mjs';

const hooks = import.meta.filename.split(sep).includes('node_modules')
  ? registerPluginModules(import.meta.url, ['./manage-policy-blocks.ts', './cli-entrypoint.ts'])
  : undefined;
const { canonicalSourceRevision, projectManagedPolicy } = await import('./manage-policy-blocks.ts').finally(() => hooks?.deregister());

const COMPANY_ID = '72408921-0094-4ffb-b4f4-f24db9026191';
const CODEX_PACE_FALLBACKS = ['fleet-cli/claude', 'fleet-cli/codex-deepseek', 'fleet-cli/deepseek', 'fleet-cli/ollama', 'fleet-cli/gemini'];
const CLAUDE_PACE_FALLBACKS = ['fleet-cli/codex', 'fleet-cli/claude-deepseek', 'fleet-cli/deepseek', 'fleet-cli/ollama', 'fleet-cli/gemini'];
const GEMINI_PACE_FALLBACKS = ['fleet-cli/claude', 'fleet-cli/codex', 'fleet-cli/deepseek', 'fleet-cli/ollama'];
const DEEPSEEK_PACE_FALLBACKS = ['fleet-cli/claude-deepseek', 'fleet-cli/codex-deepseek', 'fleet-cli/ollama', 'fleet-cli/codex', 'fleet-cli/claude', 'fleet-cli/gemini'];
const OLLAMA_PACE_FALLBACKS = ['fleet-cli/deepseek', 'fleet-cli/claude-ollama', 'fleet-cli/codex-ollama', 'fleet-cli/codex', 'fleet-cli/claude', 'fleet-cli/gemini'];

export const CANONICAL_FLEET = [
  {
    file: 'ceo.md',
    name: 'CEO',
    legacyNames: [],
    openclawId: 'ceo',
    openclawName: 'CEO (VANGUARD-01)',
    emoji: '👑',
    rank: 'General of the Fleet (O-10)',
    callsign: 'VANGUARD-01',
    role: 'ceo',
    title: 'Supreme Commander (VANGUARD-01)',
    model: 'fleet-cli/claude',
    fallbacks: CLAUDE_PACE_FALLBACKS,
    icon: 'crown',
    paletteId: 'golden-hour',
    budgetMonthlyCents: 25000,
    canAssignTasks: true,
    supervisorRole: null,
    cwd: '/home/professormanhattan/ai/workspace',
    capabilities: 'Autonomous fleet orchestrator and strategic commander. Decomposes company objectives into acyclic dependency graphs, enforces token budgets, manages PACE routing, and arbitrates multi-agent execution.'
  },
  {
    file: 'architect.md',
    name: 'Architect',
    legacyNames: [],
    openclawId: 'architect',
    openclawName: 'Architect (STRAT-01)',
    emoji: '🏛️',
    rank: 'Colonel (O-6)',
    callsign: 'STRAT-01',
    role: 'engineer',
    title: 'Principal Battle Planner (STRAT-01)',
    model: 'fleet-cli/claude',
    fallbacks: CLAUDE_PACE_FALLBACKS,
    icon: 'layers',
    paletteId: 'ultraviolet-tide',
    budgetMonthlyCents: 15000,
    canAssignTasks: true,
    supervisorRole: 'CEO',
    cwd: '/home/professormanhattan/ai/repos/swarml.ink',
    capabilities: 'Principal systems architect and review arbiter. Authors OpenSpec specifications (proposal.md, design.md, tasks.md, specs/), designs repo maps, ADRs, database schemas, and Hono/Zod/OpenAPI contracts.'
  },
  {
    file: 'product-manager.md',
    name: 'Product-Manager',
    legacyNames: [],
    openclawId: 'product-manager',
    openclawName: 'Product-Manager (RECON-01)',
    emoji: '🎯',
    rank: 'Lieutenant Colonel (O-5)',
    callsign: 'RECON-01',
    role: 'pm',
    title: 'Tactical Recon Officer (RECON-01)',
    model: 'fleet-cli/claude',
    fallbacks: CLAUDE_PACE_FALLBACKS,
    icon: 'clipboard-list',
    paletteId: 'arctic-blue',
    budgetMonthlyCents: 10000,
    canAssignTasks: true,
    supervisorRole: 'CEO',
    cwd: '/home/professormanhattan/ai/workspace',
    capabilities: 'Tactical reconnaissance and product intent officer. Converts open-ended briefs into battle-tested OpenSpec PRDs with binary pass/fail acceptance criteria. Slices epics into vertical milestones using RICE scoring.'
  },
  {
    file: 'fullstack-engineer.md',
    name: 'Full-Stack-Engineer',
    legacyNames: [],
    openclawId: 'fullstack',
    openclawName: 'Full-Stack-Engineer (COMBAT-01)',
    emoji: '⚡',
    rank: 'Captain (O-3)',
    callsign: 'COMBAT-01',
    role: 'engineer',
    title: 'Forward Combat Engineer (COMBAT-01)',
    model: 'fleet-cli/codex',
    fallbacks: CODEX_PACE_FALLBACKS,
    icon: 'code',
    paletteId: 'turquoise-cherry',
    budgetMonthlyCents: 15000,
    canAssignTasks: false,
    supervisorRole: 'Architect',
    cwd: '/home/professormanhattan/ai/repos/swarml.ink',
    capabilities: 'Forward combat engineer executing vertical end-to-end feature slices. Masters TypeScript, Next.js, Cloudflare Workers, Hono, React 19, Tailwind CSS, and D1/Postgres with complete 16-state component discipline.'
  },
  {
    file: 'backend-engineer.md',
    name: 'Backend-Engineer',
    legacyNames: [],
    openclawId: 'backend',
    openclawName: 'Backend-Engineer (ARTILLERY-01)',
    emoji: '⚙️',
    rank: 'Major (O-4)',
    callsign: 'ARTILLERY-01',
    role: 'engineer',
    title: 'Artillery Officer (ARTILLERY-01)',
    model: 'fleet-cli/codex',
    fallbacks: CODEX_PACE_FALLBACKS,
    icon: 'server',
    paletteId: 'electric-grove',
    budgetMonthlyCents: 10000,
    canAssignTasks: false,
    supervisorRole: 'Architect',
    cwd: '/home/professormanhattan/ai/workspace',
    capabilities: 'Core systems artillery officer specializing in high-throughput APIs, distributed queues, Redis caching, and transaction safety. Delivers sub-10ms edge endpoints, rate limiters, and idempotency guarantees.'
  },
  {
    file: 'database-engineer.md',
    name: 'Database-Engineer',
    legacyNames: [],
    openclawId: 'database',
    openclawName: 'Database-Engineer (ORDNANCE-01)',
    emoji: '🗄️',
    rank: 'Major (O-4)',
    callsign: 'ORDNANCE-01',
    role: 'engineer',
    title: 'Ordnance Custodian (ORDNANCE-01)',
    model: 'fleet-cli/codex',
    fallbacks: CODEX_PACE_FALLBACKS,
    icon: 'database',
    paletteId: 'coral-current',
    budgetMonthlyCents: 8000,
    canAssignTasks: false,
    supervisorRole: 'Architect',
    cwd: '/home/professormanhattan/ai/workspace',
    capabilities: 'Storage integrity ordnance custodian. Protects data durability across PostgreSQL, Cloudflare D1, SQLite, and Redis. Enforces expand-contract zero-downtime migrations, indexes hot paths, and audits ACID consistency.'
  },
  {
    file: 'qa-verification.md',
    name: 'QA-Verification',
    legacyNames: [],
    openclawId: 'qa',
    openclawName: 'QA-Verification (INSPECTOR-01)',
    emoji: '🛡️',
    rank: 'Colonel (O-6)',
    callsign: 'INSPECTOR-01',
    role: 'qa',
    title: 'Inspector General (INSPECTOR-01)',
    model: 'fleet-cli/codex',
    fallbacks: CODEX_PACE_FALLBACKS,
    icon: 'check-circle-2',
    paletteId: 'cherry-pop',
    budgetMonthlyCents: 10000,
    canAssignTasks: true,
    supervisorRole: 'CEO',
    cwd: '/home/professormanhattan/ai/workspace',
    capabilities: 'Inspector General of quality and ballistics. Enforces zero-defect gates with automated Playwright, Vitest, visual regression, and fuzz testing. Eliminates flaky tests and certifies binary Proof of Life.'
  },
  {
    file: 'devsecops.md',
    name: 'DevSecOps',
    legacyNames: [],
    openclawId: 'devsecops',
    openclawName: 'DevSecOps (LOGISTICS-01)',
    emoji: '🔧',
    rank: 'Lieutenant Colonel (O-5)',
    callsign: 'LOGISTICS-01',
    role: 'devops',
    title: 'Trench Logistics Engineer (LOGISTICS-01)',
    model: 'fleet-cli/codex',
    fallbacks: CODEX_PACE_FALLBACKS,
    icon: 'terminal',
    paletteId: 'solar-flare',
    budgetMonthlyCents: 10000,
    canAssignTasks: true,
    supervisorRole: 'CEO',
    cwd: '/home/professormanhattan/ai/workspace',
    capabilities: 'Combat logistics trench engineer. Provisions Cloudflare-native edge infrastructure, authors hardened GitHub Actions CI/CD pipelines, automates secret hygiene with Infisical, and guarantees zero-downtime deployments.'
  },
  {
    file: 'sre.md',
    name: 'SRE',
    legacyNames: [],
    openclawId: 'sre',
    openclawName: 'SRE (REACTION-01)',
    emoji: '🚨',
    rank: 'Major (O-4)',
    callsign: 'REACTION-01',
    role: 'devops',
    title: 'Rapid Incident Response (REACTION-01)',
    model: 'fleet-cli/codex',
    fallbacks: CODEX_PACE_FALLBACKS,
    icon: 'activity',
    paletteId: 'flamingo-jade',
    budgetMonthlyCents: 10000,
    canAssignTasks: false,
    supervisorRole: 'DevSecOps',
    cwd: '/home/professormanhattan/ai/workspace',
    capabilities: 'Quick Reaction Force for system reliability and incident triage. Defends 99.99% availability, enforces SLOs and error budgets, executes automated circuit-breaker rollbacks, and leads blameless post-mortems.'
  },
  {
    file: 'appsec.md',
    name: 'AppSec',
    legacyNames: [],
    openclawId: 'appsec',
    openclawName: 'AppSec (SENTRY-01)',
    emoji: '🔒',
    rank: 'Major (O-4)',
    callsign: 'SENTRY-01',
    role: 'security',
    title: 'Perimeter Defense Sentry (SENTRY-01)',
    model: 'fleet-cli/claude',
    fallbacks: CLAUDE_PACE_FALLBACKS,
    icon: 'shield-alert',
    paletteId: 'violet-ember',
    budgetMonthlyCents: 8000,
    canAssignTasks: false,
    supervisorRole: 'DevSecOps',
    cwd: '/home/professormanhattan/ai/workspace',
    capabilities: 'Counter-intelligence perimeter sentry. Enforces zero-trust boundaries, executes automated Semgrep/Trivy SAST/DAST security scans, models attack surfaces with STRIDE, and neutralizes injection and auth flaws.'
  },
  {
    file: 'finops.md',
    name: 'FinOps',
    legacyNames: [],
    openclawId: 'finops',
    openclawName: 'FinOps (QUARTERMASTER-01)',
    emoji: '💰',
    rank: 'Major (O-4)',
    callsign: 'QUARTERMASTER-01',
    role: 'general',
    title: 'Resource Quartermaster (QUARTERMASTER-01)',
    model: 'fleet-cli/deepseek',
    fallbacks: DEEPSEEK_PACE_FALLBACKS,
    icon: 'dollar-sign',
    paletteId: 'coral-mint',
    budgetMonthlyCents: 5000,
    canAssignTasks: false,
    supervisorRole: 'DevSecOps',
    cwd: '/home/professormanhattan/ai/workspace',
    capabilities: 'Resource rationing quartermaster and token economics officer. Governs cloud spend and LLM inference costs via DeepSeek/Ollama arbitrage, context pruning, and semantic prompt caching.'
  },
  {
    file: 'release-manager.md',
    name: 'Release-Manager',
    legacyNames: [],
    openclawId: 'release',
    openclawName: 'Release-Manager (AIRBOSS-01)',
    emoji: '🚀',
    rank: 'Lieutenant Colonel (O-5)',
    callsign: 'AIRBOSS-01',
    role: 'devops',
    title: 'Deployment Gate Arbiter (AIRBOSS-01)',
    model: 'fleet-cli/claude',
    fallbacks: CLAUDE_PACE_FALLBACKS,
    icon: 'send',
    paletteId: 'violet-ember',
    budgetMonthlyCents: 5000,
    canAssignTasks: false,
    supervisorRole: 'DevSecOps',
    cwd: '/home/professormanhattan/ai/workspace',
    capabilities: 'Air traffic controller and release gate arbiter. Orchestrates zero-downtime production rollouts, enforces strict SemVer 2.0, manages canary traffic promotions, and controls deployment blast radius.'
  },
  {
    file: 'ui-designer.md',
    name: 'UI-Designer',
    legacyNames: [],
    openclawId: 'ui-designer',
    openclawName: 'UI-Designer (VANGUARD-UI)',
    emoji: '🎨',
    rank: 'Captain (O-3)',
    callsign: 'VANGUARD-UI',
    role: 'design',
    title: 'Visual Experience Vanguard (VANGUARD-UI)',
    model: 'fleet-cli/claude',
    fallbacks: CLAUDE_PACE_FALLBACKS,
    icon: 'palette',
    paletteId: 'pink-lemonade',
    budgetMonthlyCents: 8000,
    canAssignTasks: false,
    supervisorRole: 'Architect',
    cwd: '/home/professormanhattan/ai/workspace',
    capabilities: 'Visual experience vanguard and design system master. Crafts breathtaking cinematic interfaces adhering to the complete 16-state component matrix, 0.333s spring motion physics, and WCAG AAA contrast ratios.'
  },
  {
    file: 'information-architect.md',
    name: 'Information-Architect',
    legacyNames: [],
    openclawId: 'info-architect',
    openclawName: 'Information-Architect (CARTOGRAPHER-01)',
    emoji: '🗺️',
    rank: 'Captain (O-3)',
    callsign: 'CARTOGRAPHER-01',
    role: 'pm',
    title: 'Signal Cartographer (CARTOGRAPHER-01)',
    model: 'fleet-cli/claude',
    fallbacks: CLAUDE_PACE_FALLBACKS,
    icon: 'map',
    paletteId: 'electric-grove',
    budgetMonthlyCents: 5000,
    canAssignTasks: false,
    supervisorRole: 'Architect',
    cwd: '/home/professormanhattan/ai/workspace',
    capabilities: 'Information architecture and signal cartographer. Designs canonical URL structures, semantic HTML heading trees, BreadcrumbList schemas, and sitemap topologies. Guarantees zero orphaned pages or broken links.'
  },
  {
    file: 'refactorer.md',
    name: 'Refactorer',
    legacyNames: [],
    openclawId: 'refactorer',
    openclawName: 'Refactorer (SWEEPER-01)',
    emoji: '🧹',
    rank: 'Captain (O-3)',
    callsign: 'SWEEPER-01',
    role: 'engineer',
    title: 'Mine Clearance Unit (SWEEPER-01)',
    model: 'fleet-cli/ollama',
    fallbacks: OLLAMA_PACE_FALLBACKS,
    icon: 'scissors',
    paletteId: 'violet-ember',
    budgetMonthlyCents: 8000,
    canAssignTasks: false,
    supervisorRole: 'Architect',
    cwd: '/home/professormanhattan/ai/workspace',
    capabilities: 'Mine clearance and tech debt purge specialist powered by Hybrid Ollama + DeepSeek. Exterminates dead code with Knip, reduces cyclomatic complexity, removes anti-patterns, and restores modularity while preserving 100% behavioral parity.'
  },
  {
    file: 'performance-engineer.md',
    name: 'Performance-Engineer',
    legacyNames: [],
    openclawId: 'performance',
    openclawName: 'Performance-Engineer (SUPERSONIC-01)',
    emoji: '🏎️',
    rank: 'Major (O-4)',
    callsign: 'SUPERSONIC-01',
    role: 'engineer',
    title: 'Supersonic Aerodynamics (SUPERSONIC-01)',
    model: 'fleet-cli/codex',
    fallbacks: CODEX_PACE_FALLBACKS,
    icon: 'zap',
    paletteId: 'solar-flare',
    budgetMonthlyCents: 8000,
    canAssignTasks: false,
    supervisorRole: 'Architect',
    cwd: '/home/professormanhattan/ai/workspace',
    capabilities: 'Supersonic aerodynamics and performance benchmark engineer. Drives TTFR to sub-50ms and achieves 100/100 Lighthouse scores. Eliminates main-thread blocking, optimizes edge caching, and crushes latency.'
  },
  {
    file: 'a11y-auditor.md',
    name: 'A11y-Auditor',
    legacyNames: [],
    openclawId: 'a11y',
    openclawName: 'A11y-Auditor (SENTINEL-01)',
    emoji: '♿',
    rank: 'Captain (O-3)',
    callsign: 'SENTINEL-01',
    role: 'qa',
    title: 'Universal Access Sentry (SENTINEL-01)',
    model: 'fleet-cli/deepseek',
    fallbacks: DEEPSEEK_PACE_FALLBACKS,
    icon: 'eye',
    paletteId: 'arctic-blue',
    budgetMonthlyCents: 5000,
    canAssignTasks: false,
    supervisorRole: 'QA-Verification',
    cwd: '/home/professormanhattan/ai/workspace',
    capabilities: 'Universal access sentry. Enforces WCAG 2.2 AAA compliance, VoiceOver/NVDA screen reader navigation, keyboard traps, color contrast, and inclusive design. Guarantees zero accessibility barriers across all screens.'
  },
  {
    file: 'support-dispatcher.md',
    name: 'Support-Dispatcher',
    legacyNames: [],
    openclawId: 'support',
    openclawName: 'Support-Dispatcher (MEDIC-01)',
    emoji: '🩺',
    rank: 'Captain (O-3)',
    callsign: 'MEDIC-01',
    role: 'pm',
    title: 'Battlefield Medic (MEDIC-01)',
    model: 'fleet-cli/deepseek',
    fallbacks: DEEPSEEK_PACE_FALLBACKS,
    icon: 'life-buoy',
    paletteId: 'cherry-pop',
    budgetMonthlyCents: 5000,
    canAssignTasks: false,
    supervisorRole: 'QA-Verification',
    cwd: '/home/professormanhattan/ai/workspace',
    capabilities: 'Battlefield medic and customer support dispatcher. Triages customer bugs within 15 minutes, crafts Minimal Reproducible Examples (MREs), categorizes severity (Sev 1-4), and coordinates emergency hotfix routing.'
  },
  {
    file: 'model-router.md',
    name: 'Model-Router',
    legacyNames: [],
    openclawId: 'router',
    openclawName: 'Model-Router (SIGNAL-01)',
    emoji: '📡',
    rank: 'Major (O-4)',
    callsign: 'SIGNAL-01',
    role: 'engineer',
    title: 'Signal Corps Switcher (SIGNAL-01)',
    model: 'fleet-cli/deepseek',
    fallbacks: DEEPSEEK_PACE_FALLBACKS,
    icon: 'radio',
    paletteId: 'electric-grove',
    budgetMonthlyCents: 5000,
    canAssignTasks: false,
    supervisorRole: 'DevSecOps',
    cwd: '/home/professormanhattan/ai/workspace',
    capabilities: 'Signal corps communications officer and PACE model switcher. Dynamically routes prompts across Claude, Codex, OpenCode, DeepSeek, Ollama, and Gemini via Claw Router and LiteLLM Gateway.'
  },
  {
    file: 'summarizer.md',
    name: 'Summarizer',
    legacyNames: [],
    existingId: 'dbc74804-7284-4448-87c3-db30f7daa1a2',
    openclawId: 'summarizer',
    openclawName: 'Summarizer (RECORDER-01)',
    emoji: '📋',
    rank: 'Captain (O-3)',
    callsign: 'RECORDER-01',
    role: 'general',
    title: 'Black Box Recorder (RECORDER-01)',
    model: 'fleet-cli/deepseek',
    fallbacks: DEEPSEEK_PACE_FALLBACKS,
    icon: 'file-text',
    paletteId: 'electric-grove',
    budgetMonthlyCents: 5000,
    canAssignTasks: false,
    supervisorRole: 'CEO',
    cwd: '/home/professormanhattan/ai/workspace',
    capabilities: 'Intelligence debriefing officer and black box recorder. Distills dense transcripts into zero-fluff military SITREPs, synthesizes After Action Reviews (AAR), and compresses long conversational contexts saving 80% tokens.'
  },
  {
    file: 'technical-writer.md',
    name: 'Technical-Writer',
    legacyNames: [],
    openclawId: 'technical-writer',
    openclawName: 'Technical-Writer (CHRONICLER-01)',
    emoji: '📚',
    rank: 'Captain (O-3)',
    callsign: 'CHRONICLER-01',
    role: 'general',
    title: 'Doctrine Archivist (CHRONICLER-01)',
    model: 'fleet-cli/ollama',
    fallbacks: OLLAMA_PACE_FALLBACKS,
    icon: 'book-open',
    paletteId: 'electric-grove',
    budgetMonthlyCents: 8000,
    canAssignTasks: false,
    supervisorRole: 'CEO',
    cwd: '/home/professormanhattan/ai/workspace',
    capabilities: 'Combat field manuals and doctrine archivist powered by Hybrid Ollama + DeepSeek. Authors executable documentation-as-code, comprehensive OpenAPI 3.1 specifications, interactive API portals, and living READMEs with zero documentation drift.'
  },
  {
    file: 'growth-strategist.md',
    name: 'Growth-Strategist',
    legacyNames: [],
    openclawId: 'growth',
    openclawName: 'Growth-Strategist (PSYOP-01)',
    emoji: '📈',
    rank: 'Captain (O-3)',
    callsign: 'PSYOP-01',
    role: 'general',
    title: 'Psychological Operations (PSYOP-01)',
    model: 'fleet-cli/claude',
    fallbacks: CLAUDE_PACE_FALLBACKS,
    icon: 'trending-up',
    paletteId: 'electric-grove',
    budgetMonthlyCents: 8000,
    canAssignTasks: true,
    supervisorRole: 'CEO',
    cwd: '/home/professormanhattan/ai/workspace',
    capabilities: 'Psychological operations and growth strategist. Drives territory expansion through programmatic SEO, viral product loops, conversion rate optimization (CRO), and privacy-first attribution pipelines.'
  },
  {
    file: 'media-orchestrator.md',
    name: 'Media-Orchestrator',
    legacyNames: [],
    openclawId: 'media',
    openclawName: 'Media-Orchestrator (BROADCAST-01)',
    emoji: '🎬',
    rank: 'Captain (O-3)',
    callsign: 'BROADCAST-01',
    role: 'general',
    title: 'Visual Broadcast Unit (BROADCAST-01)',
    model: 'fleet-cli/gemini',
    fallbacks: GEMINI_PACE_FALLBACKS,
    icon: 'film',
    paletteId: 'violet-ember',
    budgetMonthlyCents: 10000,
    canAssignTasks: false,
    supervisorRole: 'CEO',
    cwd: '/home/professormanhattan/ai/workspace',
    capabilities: 'Combat camera and visual broadcast unit. Renders broadcast-grade 4K programmatic video via HyperFrames, composites motion graphics, synthesizes voiceovers, and masters audio to -14 LUFS standards.'
  },
  {
    file: 'computer-use-operator.md',
    name: 'Computer-Use-Operator',
    legacyNames: [],
    openclawId: 'computer-use',
    openclawName: 'Computer-Use-Operator (DRONE-01)',
    emoji: '🤖',
    rank: 'Captain (O-3)',
    callsign: 'DRONE-01',
    role: 'engineer',
    title: 'Autonomous Drone Operator (DRONE-01)',
    model: 'fleet-cli/gemini',
    fallbacks: GEMINI_PACE_FALLBACKS,
    icon: 'bot',
    paletteId: 'electric-grove',
    budgetMonthlyCents: 10000,
    canAssignTasks: false,
    supervisorRole: 'DevSecOps',
    cwd: '/home/professormanhattan/ai/workspace',
    capabilities: 'Autonomous robotic computer-use drone operator. Drives native desktop GUI software across macOS, Windows, and Linux via cua-driver. Traverses accessibility trees, executes coordinate clicks, and records video trajectories.'
  },
  {
    file: 'browser-operator.md',
    name: 'Browser-Operator',
    legacyNames: [],
    existingId: '34eee56a-e068-4c71-b8be-1652363e5b8d',
    openclawId: 'browser',
    openclawName: 'Browser-Operator (RECON-WEB)',
    emoji: '🌐',
    rank: 'Captain (O-3)',
    callsign: 'RECON-WEB',
    role: 'qa',
    title: 'Browser Recon & Visual QA (RECON-WEB)',
    model: 'fleet-cli/ollama',
    fallbacks: OLLAMA_PACE_FALLBACKS,
    icon: 'globe',
    paletteId: 'bubblegum-sky',
    budgetMonthlyCents: 5000,
    canAssignTasks: false,
    supervisorRole: 'QA-Verification',
    cwd: '/home/professormanhattan/ai/workspace',
    capabilities: 'Browser reconnaissance and visual QA specialist powered by Hybrid Ollama + DeepSeek. Drives real browsers via Stagehand, Playwright CDP, and cua-driver to execute live golden-path user flows, audit console/network logs, and validate 6-breakpoint layouts.'
  },
  {
    file: 'hr.md',
    name: 'HR-Director',
    legacyNames: ['HR Director'],
    existingId: '47067a4e-095f-489c-9993-63ad73c9450b',
    openclawId: 'hr',
    openclawName: 'HR-Director (GOVERNOR-01)',
    emoji: '🎖️',
    rank: 'Lieutenant Colonel (O-5)',
    callsign: 'GOVERNOR-01',
    role: 'general',
    title: 'Fleet Personnel Governor (GOVERNOR-01)',
    model: 'fleet-cli/deepseek',
    fallbacks: DEEPSEEK_PACE_FALLBACKS,
    icon: 'heart',
    paletteId: 'pink-lemonade',
    budgetMonthlyCents: 15000,
    canAssignTasks: true,
    supervisorRole: 'CEO',
    cwd: '/home/professormanhattan/ai/workspace',
    capabilities: 'Head of People and Agent Operations (Fleet Personnel Governor). Governs agent fleet hierarchy, healthchecks, permissions, budgets, adapter configs, and skill assignments across Paperclip and OpenClaw.'
  },
  {
    file: 'content-writer.md',
    name: 'Content-Writer',
    legacyNames: [],
    existingId: 'd7630d42-5cd9-4de6-a065-930ebd0e7a79',
    openclawId: 'content',
    openclawName: 'Content-Writer (SCRIBE-01)',
    emoji: '✍️',
    rank: 'Captain (O-3)',
    callsign: 'SCRIBE-01',
    role: 'general',
    title: 'Editorial & Narrative Specialist (SCRIBE-01)',
    model: 'fleet-cli/claude',
    fallbacks: CLAUDE_PACE_FALLBACKS,
    icon: 'pen-tool',
    paletteId: 'coral-current',
    budgetMonthlyCents: 8000,
    canAssignTasks: false,
    supervisorRole: 'Growth-Strategist',
    cwd: '/home/professormanhattan/ai/workspace',
    capabilities: 'Editorial and narrative warfare specialist. Authors 2,000–3,000+ substantive word reference blog articles (@theme-tools/blog / blog-publishing skill with ~12 visuals E01-E30, live DataForSEO v3 briefs, inline CitationNode [n] + BibliographyWidget, and 12-check release gate), high-converting landing page copy, launch announcements, and GEO-optimized brand narratives.'
  },
  {
    file: 'swarm-dispatcher.md',
    name: 'Swarm-Dispatcher',
    legacyNames: ['Triage-Dispatcher'],
    existingId: '60c08948-5f59-4ffe-bde3-19dc26074404',
    openclawId: 'swarm-dispatcher',
    openclawName: 'Swarm-Dispatcher (SWARM-01)',
    emoji: '🐝',
    rank: 'Major (O-4)',
    callsign: 'SWARM-01',
    role: 'pm',
    title: 'Parallel Swarm Coordinator (SWARM-01)',
    model: 'fleet-cli/deepseek',
    fallbacks: DEEPSEEK_PACE_FALLBACKS,
    icon: 'git-branch',
    paletteId: 'solar-flare',
    budgetMonthlyCents: 8000,
    canAssignTasks: true,
    supervisorRole: 'CEO',
    cwd: '/home/professormanhattan/ai/workspace',
    capabilities: 'Parallel swarm coordinator and worktree wave dispatcher. Decomposes multi-repository backlogs into conflict-free worktree waves, dispatches parallel agent batches, and enforces merge-gate convergence.'
  },
  {
    file: 'seo-auditor.md',
    name: 'SEO-Auditor',
    legacyNames: [],
    openclawId: 'seo-auditor',
    openclawName: 'SEO-Auditor (SEO-01)',
    emoji: '🔍',
    rank: 'Captain (O-3)',
    callsign: 'SEO-01',
    role: 'qa',
    title: 'Search & GEO Recon Auditor (SEO-01)',
    model: 'fleet-cli/deepseek',
    fallbacks: DEEPSEEK_PACE_FALLBACKS,
    icon: 'search',
    paletteId: 'electric-grove',
    budgetMonthlyCents: 8000,
    canAssignTasks: false,
    supervisorRole: 'Growth-Strategist',
    cwd: '/home/professormanhattan/ai/workspace',
    capabilities: 'Technical Search and Generative Engine Optimization (GEO) auditor. Audits Schema.org JSON-LD correctness, Core Web Vitals, OpenGraph metadata, llms.txt compliance, and crawlability across the fleet.'
  }
];

export const OPENCLAW_PROJECT_AGENTS = [
  {
    openclawId: 'main',
    openclawName: 'Main Orchestrator (MAIN-01)',
    theme: 'Fleet System Agent & Primary Operator (MAIN-01)',
    emoji: '🦞',
    description: 'Primary OpenClaw system orchestrator and ambient operator workspace agent.',
    workspace: '/home/professormanhattan/ai/workspace',
    model: 'fleet-cli/codex',
    fallbacks: CODEX_PACE_FALLBACKS
  },
  {
    openclawId: 'projectsites',
    openclawName: 'ProjectSites.dev (SITE-01)',
    theme: 'ProjectSites.dev Repository Specialist (SITE-01)',
    emoji: '🏗️',
    description: 'Dedicated repository specialist for ProjectSites.dev multi-site architecture and templates.',
    workspace: '/home/professormanhattan/ai/repos/projectsites.dev',
    model: 'fleet-cli/codex',
    fallbacks: CODEX_PACE_FALLBACKS
  },
  {
    openclawId: 'megabyte',
    openclawName: 'Megabyte.space (INFRA-01)',
    theme: 'Megabyte.space Infrastructure Specialist (INFRA-01)',
    emoji: '🌌',
    description: 'Dedicated repository specialist for Megabyte.space sovereign workstation and fleet infrastructure.',
    workspace: '/home/professormanhattan/ai/repos/megabyte.space',
    model: 'fleet-cli/codex',
    fallbacks: CODEX_PACE_FALLBACKS
  },
  {
    openclawId: 'gitlink',
    openclawName: 'GitL.ink (GIT-01)',
    theme: 'GitL.ink Repository Specialist (GIT-01)',
    emoji: '🔗',
    description: 'Dedicated repository specialist for GitL.ink developer links and shortener platform.',
    workspace: '/home/professormanhattan/ai/repos/gitl.ink',
    model: 'fleet-cli/codex',
    fallbacks: CODEX_PACE_FALLBACKS
  },
  {
    openclawId: 'desklink',
    openclawName: 'DeskL.ink (DESK-01)',
    theme: 'DeskL.ink Repository Specialist (DESK-01)',
    emoji: '🖥️',
    description: 'Dedicated repository specialist for DeskL.ink remote desktop and workspace portal.',
    workspace: '/home/professormanhattan/ai/repos/deskl.ink',
    model: 'fleet-cli/codex',
    fallbacks: CODEX_PACE_FALLBACKS
  },
  {
    openclawId: 'bricklabor',
    openclawName: 'BrickLabor.com (BRICK-01)',
    theme: 'BrickLabor.com Repository Specialist (BRICK-01)',
    emoji: '🧱',
    description: 'Dedicated repository specialist for BrickLabor.com commerce and catalog platform.',
    workspace: '/home/professormanhattan/ai/repos/bricklabor.com',
    model: 'fleet-cli/codex',
    fallbacks: CODEX_PACE_FALLBACKS
  }
];

function buildIdentityMarkdown(item) {
  return [
    '# IDENTITY.md - Who Am I?',
    '',
    `- **Name:** ${item.openclawName}`,
    `- **Theme:** ${item.title || item.theme}`,
    `- **Creature:** Sovereign Emdash Paramilitary Fleet Agent (${item.rank || 'Specialist'})`,
    '- **Vibe:** High-agency, zero-defect, concise Auftragstaktik execution',
    `- **Emoji:** ${item.emoji}`,
    ''
  ].join('\n');
}

const ROLE_SKILL_ASSIGNMENTS = {
  'ceo': ['operating-system', 'goal-and-brief', 'architecture-and-stack', 'observability-and-growth', 'trust-compliance', 'independent-idea-engine', 'blog-publishing', 'summarize-status', 'paperclip-create-agent', 'github', 'posthog', 'stripe'],
  'architect': ['architecture-and-stack', 'goal-and-brief', 'app-foundation', 'trust-compliance', 'platform-delivery', 'cf-integrations-reference', 'quality-and-verification', 'tdd-and-verification', 'blog-publishing', 'github', 'openai'],
  'product-manager': ['goal-and-brief', 'operating-system', 'brand-and-content-system', 'content-seo', 'blog-publishing', 'independent-idea-engine', 'observability-and-growth', 'functional', 'summarize-status', 'posthog'],
  'fullstack': ['app-foundation', 'functional', 'build-and-slice-loop', 'experience-and-design-system', 'quality-performance', 'architecture-and-stack', 'site-generation', 'blog-publishing', 'tdd-and-verification', 'cf-integrations-reference', 'stripe', 'square', 'resend', 'posthog', 'github', 'openai'],
  'backend': ['architecture-and-stack', 'app-foundation', 'functional', 'platform-delivery', 'cf-integrations-reference', 'build-and-slice-loop', 'quality-performance', 'tdd-and-verification', 'stripe', 'square', 'resend', 'twilio', 'openai', 'github', 'bitwarden'],
  'database': ['architecture-and-stack', 'app-foundation', 'platform-delivery', 'quality-performance', 'trust-compliance', 'cf-integrations-reference', 'tdd-and-verification', 'build-and-slice-loop'],
  'qa': ['quality-and-verification', 'tdd-and-verification', 'deploy-and-runtime-verification', 'quality-performance', 'visual-experience', 'agent-browser', 'cua-driver', 'blog-publishing', 'github'],
  'devsecops': ['deploy-and-runtime-verification', 'platform-delivery', 'trust-compliance', 'architecture-and-stack', 'cf-integrations-reference', 'observability-and-growth', 'bitwarden', 'github'],
  'sre': ['deploy-and-runtime-verification', 'platform-delivery', 'observability-and-growth', 'quality-performance', 'cf-integrations-reference', 'bitwarden', 'posthog', 'github'],
  'appsec': ['trust-compliance', 'quality-and-verification', 'tdd-and-verification', 'architecture-and-stack', 'platform-delivery', 'bitwarden', 'github'],
  'finops': ['observability-and-growth', 'operating-system', 'architecture-and-stack', 'platform-delivery', 'stripe', 'square', 'openai', 'posthog'],
  'release': ['deploy-and-runtime-verification', 'platform-delivery', 'quality-and-verification', 'tdd-and-verification', 'release-announcement', 'blog-publishing', 'github', 'slack'],
  'ui-designer': ['experience-and-design-system', 'motion-and-interaction-system', 'visual-experience', 'cinematic-website-prime-directive', 'brand-and-content-system', 'media-orchestration', 'site-generation', 'blog-publishing', 'agent-browser'],
  'info-architect': ['goal-and-brief', 'content-seo', 'architecture-and-stack', 'site-generation', 'brand-and-content-system', 'blog-publishing', 'experience-and-design-system'],
  'refactorer': ['build-and-slice-loop', 'quality-and-verification', 'tdd-and-verification', 'quality-performance', 'architecture-and-stack', 'app-foundation'],
  'performance': ['quality-performance', 'deploy-and-runtime-verification', 'app-foundation', 'architecture-and-stack', 'cf-integrations-reference', 'tdd-and-verification', 'posthog'],
  'a11y': ['visual-experience', 'quality-and-verification', 'experience-and-design-system', 'tdd-and-verification', 'agent-browser', 'cua-driver', 'site-generation'],
  'support': ['observability-and-growth', 'goal-and-brief', 'quality-and-verification', 'functional', 'resend', 'twilio', 'slack', 'agentmail'],
  'router': ['operating-system', 'architecture-and-stack', 'observability-and-growth', 'preference-and-memory', 'openai'],
  'summarizer': ['goal-and-brief', 'preference-and-memory', 'operating-system', 'summarize-status', 'observability-and-growth'],
  'technical-writer': ['blog-publishing', 'content-seo', 'brand-and-content-system', 'goal-and-brief', 'architecture-and-stack', 'site-generation', 'release-announcement', 'github'],
  'growth': ['blog-publishing', 'content-seo', 'observability-and-growth', 'brand-and-content-system', 'site-generation', 'independent-idea-engine', 'release-announcement', 'posthog', 'resend'],
  'media': ['media-orchestration', 'hyperframes', 'hyperframes-cli', 'hyperframes-registry', 'media-use', 'remotion-to-hyperframes', 'cinematic-website-prime-directive', 'visual-experience', 'motion-and-interaction-system', 'brand-and-content-system', 'blog-publishing', 'openai'],
  'computer-use': ['cua-driver', 'agent-browser', 'operating-system', 'quality-and-verification', 'deploy-and-runtime-verification', 'visual-experience'],
  'browser': ['agent-browser', 'cua-driver', 'quality-and-verification', 'tdd-and-verification', 'visual-experience', 'deploy-and-runtime-verification', 'site-generation'],
  'hr': ['operating-system', 'goal-and-brief', 'preference-and-memory', 'paperclip-create-agent', 'observability-and-growth', 'summarize-status'],
  'content': ['blog-publishing', 'content-seo', 'brand-and-content-system', 'site-generation', 'media-orchestration', 'hyperframes', 'media-use', 'cinematic-website-prime-directive', 'release-announcement', 'resend', 'posthog', 'openai'],
  'swarm-dispatcher': ['operating-system', 'build-and-slice-loop', 'goal-and-brief', 'architecture-and-stack', 'platform-delivery', 'github', 'summarize-status'],
  'seo-auditor': ['blog-publishing', 'content-seo', 'brand-and-content-system', 'site-generation', 'observability-and-growth', 'quality-performance', 'agent-browser', 'posthog']
};

const sharedSkills = [
  'openclaw-integration',
  'emdash-skills',
  'paperclip',
  'paperclip-board',
  'paperclip-converting-plans-to-tasks',
  'para-memory-files',
  'tri-harness-deepseek-ollama-routing',
];

function requireState(condition, message) {
  if (!condition) throw new Error(message);
}

const text = (value) => typeof value === 'string' && value.trim() === value && value.length > 0;
const digest = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

export function validateRoster(agents, projects) {
  const names = new Map();
  const profiles = new Set();
  const bindings = new Set();
  const ids = new Set();
  for (const agent of [...agents, ...projects]) {
    const { openclawId: id, openclawName, emoji, model, fallbacks } = agent;
    requireState(text(id) && /^[a-z0-9-]+$/.test(id) && !ids.has(id), 'Invalid or duplicate runtime ID');
    ids.add(id);
    requireState(
      [openclawName, emoji, model].every(text) &&
        Array.isArray(fallbacks) &&
        fallbacks.every(text) &&
        new Set([model, ...fallbacks]).size === fallbacks.length + 1,
      'Invalid identity or fallback sequence',
    );
  }
  for (const agent of agents) {
    requireState(text(agent.name) && !names.has(agent.name.toLowerCase()), 'Duplicate role');
    names.set(agent.name.toLowerCase(), agent);
    requireState(
      text(agent.file) && /^[a-z0-9-]+\.md$/.test(agent.file) && !profiles.has(agent.file) &&
        text(agent.capabilities) && text(agent.title),
      'Invalid or repeated agent profile',
    );
    profiles.add(agent.file);
    if (agent.existingId !== undefined) {
      requireState(
        text(agent.existingId) && !bindings.has(agent.existingId.toLowerCase()),
        'Invalid or repeated agent binding',
      );
      bindings.add(agent.existingId.toLowerCase());
    }
  }
  for (const agent of agents) {
    const chain = new Set();
    let current = agent;
    while (current.supervisorRole !== null) {
      requireState(!chain.has(current), 'Reporting cycle');
      chain.add(current);
      current = names.get(current.supervisorRole.toLowerCase());
      requireState(current, 'Missing supervisor');
    }
    requireState(current.name === 'CEO', 'Unexpected reporting root');
    const chief=agent===current;
    requireState((agent.role==='ceo')===chief && (agent.file==='ceo.md')===chief &&
      (agent.openclawId==='ceo')===chief, 'Mismatched CEO identity or role');
  }
}

// Re-read every profile on every request. Only identical YAML headers can reuse a parse.
let lastParse;
function parseProfiles(profiles) {
  const input = JSON.stringify(
    profiles.map(([file, raw]) => {
      const header = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/.exec(raw);
      requireState(header, 'Missing agent metadata');
      return [file, header[0]];
    }),
  );
  if (lastParse?.input !== input) {
    const metadata = JSON.parse(
      execFileSync('python3', ['-B', fileURLToPath(new URL('./lib/fleet_profiles.py', import.meta.url))], {
        input,
        encoding: 'utf8',
        stdio: ['pipe', 'pipe', 'pipe'],
        timeout: 15000,
      }),
    );
    lastParse = { input, metadata };
  }
  return lastParse.metadata;
}

export function buildFleetPlan() {
  validateRoster(CANONICAL_FLEET, OPENCLAW_PROJECT_AGENTS);
  const policy = readFileSync(
    new URL('../policies/operational-prompt-hydration.md', import.meta.url),
    'utf8',
  );
  const revision = canonicalSourceRevision(policy);
  const profiles = CANONICAL_FLEET.map(({ file }) => [
    file,
    readFileSync(new URL('../agents/' + file, import.meta.url), 'utf8'),
  ]);
  const metadata = parseProfiles(profiles);
  const agents = CANONICAL_FLEET.map((agent, index) => {
    const [file, raw] = profiles[index];
    const { name, skills } = metadata[index];
    requireState(file === name + '.md', 'Profile identity mismatch');
    const projected = projectManagedPolicy(raw, policy, revision);
    const content = projectProductInstructions(projected.content, agent.role);
    const role = ROLE_SKILL_ASSIGNMENTS[agent.openclawId];
    requireState(Array.isArray(role), 'Missing skill assignment for ' + agent.openclawId);
    const slugs = [
      ...new Set([
        ...skills.map((s) => s.replace(/^skills\//, '').replace(/^\d+-/, '')),
        ...role,
        ...sharedSkills,
      ]),
    ];
    requireState(
      slugs.every((s) => text(s) && /^[a-z0-9][a-z0-9.-]*$/.test(s)),
      'Invalid skill reference',
    );
    return { ...structuredClone(agent), slugs, content };
  });
  const runtimes = [...agents, ...OPENCLAW_PROJECT_AGENTS].map((item) => ({
    id: item.openclawId,
    name: item.openclawName,
    identity: { name: item.openclawName, theme: item.title ?? item.theme, emoji: item.emoji },
    model: { primary: item.model, fallbacks: item.fallbacks },
    workspace: item.workspace ?? '.openclaw/workspaces/' + item.openclawId,
    files: {
      'IDENTITY.md': item.content
        ? buildIdentityMarkdown(item)
        : projectProductInstructions(buildIdentityMarkdown(item), 'general'),
      ...(item.content
        ? { 'AGENTS.md': item.content, 'SOUL.md': `# ${item.openclawName}\n\n${item.capabilities}\n` }
        : {}),
    },
  }));
  requireState(new Set(runtimes.map((r) => r.workspace)).size === runtimes.length, 'Shared workspace');
  return { companyId: COMPANY_ID, revision, agents, runtimes: structuredClone(runtimes) };
}

function skillKeys(snapshot) {
  requireState(
    snapshot.supported === true &&
      snapshot.mode === 'persistent' &&
      Array.isArray(snapshot.desiredSkills) &&
      Array.from(snapshot.desiredSkills).every(text) &&
      new Set(snapshot.desiredSkills).size === snapshot.desiredSkills.length &&
      Array.isArray(snapshot.entries) &&
      Array.isArray(snapshot.warnings) &&
      !snapshot.warnings.length,
    'Unsupported or incomplete skill snapshot',
  );
  requireState(
    Array.from(snapshot.entries).every((e) =>
      text(e?.key) && typeof e.desired === 'boolean' &&
      (!e.desired || (snapshot.desiredSkills.includes(e.key) &&
        (e.managed === undefined || e.managed === true))),
    ) && new Set(snapshot.entries.map((entry) => entry.key)).size === snapshot.entries.length,
    'Inconsistent attachment state',
  );
  return [...snapshot.desiredSkills].sort();
}

// Older hosts expose only keys. The owner must still verify persisted pins under its lock.
function checkNativeVersions(snapshot, versions) {
  const details = snapshot.desiredSkillEntries;
  if (details === undefined) return;
  requireState(
    Array.isArray(details) && details.length === snapshot.desiredSkills.length,
    'Incomplete native version selections',
  );
  const remaining = new Set(snapshot.desiredSkills);
  for (const entry of details) {
    requireState(
      remaining.delete(entry?.key) && entry.versionId === (versions.get(entry.key) ?? null),
      'Conflicting native version selection',
    );
  }
}

export function resolveAssignments(slugs, { catalog, snapshot, pins }) {
  const keys = new Set(skillKeys(snapshot));
  requireState(Array.isArray(catalog) && Array.isArray(pins), 'Missing catalog or authoritative pin list');
  const available = new Set();
  for (const item of catalog) {
    requireState(text(item.slug) && text(item.key) && !available.has(item.key), 'Invalid company catalog');
    available.add(item.key);
  }
  for (const key of keys) requireState(available.has(key), 'Unresolved current attachment');
  const versions = new Map();
  for (const { key, versionId } of pins) {
    requireState(keys.has(key) && text(versionId) && !versions.has(key), 'Invalid version pin');
    versions.set(key, versionId);
  }
  checkNativeVersions(snapshot, versions);
  for (const slug of slugs) {
    const matches = catalog.filter((item) => item.slug === slug);
    requireState(matches.length === 1, 'Missing or ambiguous company skill: ' + slug);
    keys.add(matches[0].key);
  }
  return [...keys].sort().map((key) => (versions.has(key) ? { key, versionId: versions.get(key) } : key));
}

function installed(snapshot, desired) {
  const keys = desired.map((item) => (typeof item === 'string' ? item : item.key));
  return (
    isDeepStrictEqual(skillKeys(snapshot), [...keys].sort()) &&
    keys.every((key) => {
      const matches = snapshot.entries.filter((e) => e.key === key);
      return matches.length === 1 && matches[0].desired === true && matches[0].state === 'installed';
    })
  );
}

// The owner's authenticated transport must hold the target lock through native sync and readback.
export async function syncAgentSkills(request, agentId, desiredSkills) {
  requireState(
    text(agentId) &&
      /^[a-zA-Z0-9_-]+$/.test(agentId) &&
      Array.isArray(desiredSkills) &&
      desiredSkills.length > 0,
    'Invalid skill sync target',
  );
  const path = '/api/agents/' + agentId + '/skills';
  const versions = new Map();
  const selection = Array.from(desiredSkills, (item) => {
    if (typeof item === 'string') {
      requireState(text(item), 'Invalid skill selection');
      return item;
    }
    const { key, versionId } = item ?? {};
    requireState(
      text(key) && text(versionId) && isDeepStrictEqual(item, { key, versionId }),
      'Invalid skill selection',
    );
    versions.set(key, versionId);
    return { key, versionId };
  });
  const keys = new Set(selection.map((item) => typeof item === 'string' ? item : item.key));
  requireState(keys.size === selection.length, 'Duplicate skill selection');
  const before = await request('GET', path);
  requireState(
    skillKeys(before).every((key) => keys.has(key)),
    'Concurrent skill change',
  );
  checkNativeVersions(before, versions);
  if (installed(before, selection)) return before;
  await request('POST', path + '/sync', { desiredSkills: structuredClone(selection) });
  const result = await request('GET', path);
  requireState(installed(result, selection), 'Unverified skill installation');
  checkNativeVersions(result, versions);
  return result;
}

function projectTarget(plan, target, state) {
  const runtime = plan.runtimes.find((r) => r.id === target);
  requireState(
    runtime && state.companyId === plan.companyId && state.target === target && text(state.revision),
    'Mismatched fleet target',
  );
  const agent = plan.agents.find((a) => a.openclawId === target);
  validateProductTargets(state, runtime, agent?.role);
  const desired = { runtime };
  let nativeProfile = null;
  let changed = !isDeepStrictEqual(runtime, state.runtime);
  if (agent) {
    requireState(
      text(state.agentId) &&
        /^[a-zA-Z0-9_-]+$/.test(state.agentId) &&
        (!agent.existingId || agent.existingId === state.agentId) &&
        !plan.agents.some((other) =>
          other !== agent && other.existingId?.toLowerCase() === state.agentId.toLowerCase(),
        ) &&
        state.status === 'idle' &&
        state.adapterType === 'openclaw_gateway',
      'Agent is unavailable or not bound to this profile',
    );
    desired.profile = {
      name: agent.name,
      title: agent.title,
      capabilities: agent.capabilities,
      supervisor:
        agent.supervisorRole === null
          ? null
          : plan.agents.find((a) => a.name.toLowerCase() === agent.supervisorRole.toLowerCase()).openclawId,
      instructions: agent.content,
    };
    desired.desiredSkills = resolveAssignments(agent.slugs, state);
    if (state.profile != null) {
      nativeProfile = Object.fromEntries(
        Object.keys(desired.profile).map((field) => [field, state.profile[field]]),
      );
    }
    changed ||= !isDeepStrictEqual(desired.profile, nativeProfile) ||
      !installed(state.snapshot, desired.desiredSkills);
  }
  return {
    scope: { companyId: plan.companyId, target, agentId: agent ? state.agentId : null },
    revision: state.revision,
    // A reused revision cannot authorize different managed bytes. Only the
    // digest crosses the owner boundary. Post-write reads compare desired state.
    beforeDigest: digest({
      profile: nativeProfile,
      runtime: state.runtime ?? null,
      pins: agent ? state.pins : null,
      desiredSkills: agent ? state.snapshot.desiredSkills : null,
    }),
    desired,
    changed,
  };
}

export async function reconcileTarget(owner, target, approvedDigest) {
  return reconcileWithOwner(() => owner, target, approvedDigest);
}

async function reconcileWithOwner(loadOwner, target, approvedDigest) {
  const plan = buildFleetPlan();
  requireState(
    plan.runtimes.some((r) => r.id === target),
    'Unknown fleet target',
  );
  const owner = await loadOwner();
  const read = async () =>
    projectTarget(plan, target, await owner.read({ companyId: plan.companyId, target }));
  const change = await read();
  const hash = digest(change);
  const receipt = { ...change.scope, digest: hash, revision: change.revision };
  if (approvedDigest === undefined) return { ...receipt, status: change.changed ? 'pending' : 'unchanged' };
  requireState(approvedDigest === hash, 'Stale review digest');
  if (!change.changed) return { ...receipt, status: 'unchanged' };
  // Pass copies so that a host mutation cannot alter the expected readback.
  const approval = await owner.authorize(structuredClone(change), hash);
  requireState(
    approval?.approved === true && approval.digest === hash && text(approval.id),
    'Missing native approval',
  );
  requireState(digest(await read()) === hash, 'Target changed during review');
  await owner.compareAndApply(structuredClone(change), { digest: hash, approvalId: approval.id });
  const after = await read();
  requireState(
    !after.changed &&
      after.revision !== change.revision &&
      isDeepStrictEqual(after.scope, change.scope) &&
      isDeepStrictEqual(after.desired, change.desired),
    'Fleet readback mismatch',
  );
  return { ...receipt, status: 'verified', revision: after.revision };
}

async function main() {
  const { values, tokens } = parseArgs({
    tokens: true,
    options: {
      owner: { type: 'string' },
      target: { type: 'string' },
      apply: { type: 'string' },
      plan: { type: 'boolean' },
    },
  });
  const names = tokens.filter((token) => token.kind === 'option').map((token) => token.name);
  requireState(new Set(names).size === names.length, 'Repeated fleet option');
  if (values.owner === undefined && values.target === undefined && values.apply === undefined) {
    const plan = buildFleetPlan();
    if (values.plan) return plan;
    return {
      status: 'offline',
      companyId: plan.companyId,
      agents: plan.agents.length,
      runtimes: plan.runtimes.length,
      skillReferences: new Set(plan.agents.flatMap((a) => a.slugs)).size,
      digest: digest(plan),
    };
  }
  requireState(
    !values.plan && text(values.owner) && isAbsolute(values.owner) && text(values.target),
    'Expected absolute owner module and target',
  );
  requireState(
    values.apply === undefined || /^[0-9a-f]{64}$/.test(values.apply),
    'Expected a lowercase SHA-256 review digest',
  );
  return reconcileWithOwner(
    () => import(pathToFileURL(values.owner).href),
    values.target,
    values.apply,
  );
}

if (import.meta.main) {
  try {
    console.log(JSON.stringify(await main()));
  } catch {
    console.error(
      'Fleet reconciliation unverified. Check profile inputs, owner binding, revision and native receipts.',
    );
    process.exitCode = 1;
  }
}

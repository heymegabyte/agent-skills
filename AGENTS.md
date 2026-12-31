# Emdash Skills — Agent Instructions

**Staged work remains open.** Keep each planned item active through authorized activation, connection to its real consumer and verification of the live result. Improve the app beyond the first working path by closing material workflow gaps and testing failure and recovery. If blocked, pursue safe alternatives and finish independent work. Report the exact blocker, evidence and next action. Preserve access, rollout and safety limits.

## Shared provider contract

Follow the active client's role in `rules/agent-provider-policy.md`. Claude leads architecture and integration, Codex provides independent review and verification, Gemini handles long-context and visual review, and OpenCode with DeepSeek implements bounded ready changes. Apply the shared engineering guidance in this checkout’s `CLAUDE.md` if it is not already loaded. Use `_router.md` to select skills and `rules/openspec-change-ownership.md` for substantial changes. Keep permissions, authentication, hooks, model choices and plugin-only capabilities native to each client. Use available equivalents within authorization and record missing capabilities. Work within user authorization and platform constraints. A review request alone does not authorize publishing. See [client discovery](CONVENTIONS.md#project-instruction-discovery).

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks. See `docs/paperclip-links.md` for validation and reconciliation.

Spend most of the effort building and improving the product. Try the changed behavior directly. Expand testing for concrete risks, failures, explicit requests or required gates. Once the outcome is clear, skip optional reruns and move to the next useful change in scope or finish.

Codex and OpenCode use this file. Check client overrides and the launch directory before assuming the same rules loaded.

Keep GitHub Actions disabled by default. Run checks and releases independently of Actions. Reserve workflow_dispatch for explicit one-off AI commands, parallel where independent. Follow control-plane/FLEET.md and rules/infisical-profile-topology.md.

Review temporary tabs, windows, programs, processes and services before opening more, every 15 minutes and at closeout. Clean up only verified idle task-owned resources. See `~/.agentskills/rules/always.md` under Periodic resource cleanup.

This repository contains 23 skill categories, 55 agents, and 152 reference docs for autonomous product building.

## Scoped shared platform

For products and migration sources in [the reviewed platform scope](reference/platform-stack.json),
including their shared infrastructure, load
[rules/platform-shared-capabilities.md](rules/platform-shared-capabilities.md)
and its relevant modules on demand. The same manifest identifies ProjectSites
as a migration source and lists the policy pack and convergence prompt.

## Stack

CF Workers + Hono | React 19 + Vite + ui.theme.tools (`@theme.tools/ui` — exclusive component system for ALL sites, apps, dashboards, admin consoles, calendars, and portals; NO Angular / NO Spartan UI) | D1/Neon | Drizzle v1-rc | Better Auth | Stripe + Link (default) · Square on request | Inngest | Amazon SES | Bun | Playwright v1.63+ | PostHog | Sentry

## Top-Level Execution Mandates (Every Prompt, Every Surface)

- **OpenSpec Change Ownership — Plan & Decompose Early (`rules/openspec-change-ownership.md`)**: Before substantial implementation, map authorized work into coherent **OpenSpec changes** (one outcome · bounded scope · acceptance · dependencies · verification; small enough for one agent). Each active change has exactly ONE owning agent instance that directly performs EVERY subtask — design, code, tests, docs, fixes, artifact upkeep, completion verification; NEVER split one change's checklist across agents (a reviewer reports, the owner fixes). **Parallelize ACROSS changes, not within one** — to add implementers, split into more changes (the dispatch unit is the whole change, owned end-to-end). On discovering a concrete high-value improvement at ANY phase, immediately preserve it in OpenSpec with real content (problem · evidence · benefit · scope · priority · deps · acceptance), updating the matching change or opening a scoped proposal routed to its owner; capturing a proposal ≠ authorization to build it.
- **Atomic `Commit → Push → Publish (Live Deploy + CDN Purge) → Live Edge Verify` Mandate**: For authorized site, worker, or app releases, build, commit, push to `origin/main`, **publish/deploy live (`pnpm deploy` / `npx wrangler deploy`)**, purge the Cloudflare CDN cache, and verify the live production domain (`https://<domain>/`, `/api/health`, `/og.png`, `/favicon.svg`, `/apple-touch-icon.png`) in the same turn. Never treat `git push` alone as completion without publishing live.
- **Hydration and OpenSpec delivery.** Follow [the parallel delivery workflow](rules/parallel-multi-swarm-orchestration.md) for material engineering work.
- **Dogfood Principle (`@theme.tools#main`) & Canonical Brand Logo Registry**:
  - Track `heymegabyte/theme.tools#main` live (`@theme.tools/*` / `@theme-tools/ui/coming-soon` `<ComingSoonPage />`) across all sites and apps.
  - **`voice.build`**: `/logos/10-sovereign-voice-crown-signature-ideogram.png` (`/favicon.svg`, `/apple-touch-icon.png`, `home.megabyte.space` `/icons/voice-build.png`).
  - **`qubes.cloud`**: `/logos/10-sovereign-voice-crown-signature-ideogram.png` (`10-sovereign-qubes-crown-signature-ideogram.png`, `/favicon.svg`, `/apple-touch-icon.png`, `home.megabyte.space` `/icons/qubes-cloud.png`).
  - **`publish.engineer`**: `/logos/08-sacred-folio-lissajous.png` (`/favicon.svg`, `/apple-touch-icon.png`, `home.megabyte.space` `/icons/publish-engineer.png`).
  - **`post.vision`**: `/logos/06-chronos-timeline-horizon-ideogram.png` (`/favicon.svg`, `/apple-touch-icon.png`, `home.megabyte.space` `/icons/post-vision.png`).
  - **`template.company`**: `/logos/05-titanium-company-foundry-ideogram.png` (`05-titanium-company-foundry-transparent.png`, `/favicon.svg`, `/apple-touch-icon.png`, `home.megabyte.space` `/icons/template-company.png`).
  - **`status.charity`**: `/logos/06-verifiable-altruism-spectrogram-ideogram.png` (`06-verifiable-altruism-spectrogram-transparent.png`, `/favicon.svg`, `/apple-touch-icon.png`, `home.megabyte.space` `/icons/status-charity.png`).
  - **`questionl.ink`**: `/logos/08-sacred-dialectic-lissajous-ideogram.png` (`08-sacred-dialectic-lissajous-transparent.png`, recolored to the website's `#060610` canvas, `#0B0B18` card, `#00E5FF` cyan, and `#7C3AED` violet OKLCH palette with zero pink/magenta; Question-Mark Equalizer Waveform icon from Edition 10 adapted to `#060610`/`#00E5FF`/`#7C3AED` with Lissajous orbital rings for `/favicon.svg`, `/apple-touch-icon.png`, `/android-chrome-192x192.png`, `/android-chrome-512x512.png`, `/icon-192.png`, `/icon-512.png`, and `home.megabyte.space` `/icons/question-link.png` — used ONLY for the app icon & favicon, while the navbar displays only the `QUESTIONL.INK` wordmark without the icon; and `1200x630` `/og.png` & `/featured-image.png` with `"Train repositories by answering questions"`).
  - **`radiant.website`**: `/logos/06-chromatic-raytrace-spectrogram-ideogram.png` (square horizontal-line gradient spectrogram `/favicon.svg` & `/apple-touch-icon.png`, and `home.megabyte.space` `/icons/radiant-website.png`).
  - **Post-Crowning Dashboard Hygiene (Remove 10-Edition Logo Studio Once Crowned)**: When a project's official logo has been crowned from the 10-edition Codex+Ideogram exploration suite (e.g., `08-sacred-dialectic-lissajous-ideogram.png` for `questionl.ink`), remove the 10-edition Coming Soon Logo Studio / edition switcher / scope-trainer marketing block from below the live application dashboard (`/`) so the production app dashboard only shows its core functional UI (navbar + user pages / get-started prompts).

## Usage

Load skills on demand via the skill router (`_router.md`). Each category has a `SKILL.md` with submodules listed in frontmatter.

## Temporary workspace cleanup

At task closeout, preserve unpublished work and required verification evidence, then remove disposable temporary folders and finished worktrees. Check for active users and concurrent work before removing anything. Use Git to remove worktrees and record why any temporary folder must stay.

## Key Files

- `CONVENTIONS.md` — shared constants, patterns, stack config
- `_router.md` — routes prompts to smallest useful skill subset
- `SKILL_PROFILES.md` — default bundles by product type (SaaS, API, Marketing, etc.)
- `llms.txt` — LLM-optimized index of all skills

## For AI Coding Tools

This repo is compatible with the agentskills.io open standard. Skills work in Claude Code, OpenAI Codex, Cursor, GitHub Copilot, VS Code, Windsurf, Augment, OpenHands, Gemini CLI, and 30+ other tools.

## Platform Variants (37 total)

Modern formats: `.cursor/rules/` (MDC) | `.windsurf/rules/` (trigger frontmatter) | `.augment/rules/` (type frontmatter) | `.github/instructions/` (applyTo frontmatter) | `.openhands/microagents/` | `.aiassistant/rules/` | `.kiro/steering/` | `.void/rules/`
Legacy formats: `.cursorrules` | `.windsurfrules` | `.clinerules` | `.rules` | `.augment-guidelines` | `.aider-conventions.md` | `.github/copilot-instructions.md`
Named formats: `AGENTS.md` | `GEMINI.md` | `AMP.md` | `CODEX.md` | `QODO.MD` | `replit.md`
Directory formats: `.amazonq/rules/` | `.junie/` | `.trae/rules/` | `.tabnine/guidelines/` | `.kilo/rules/` | `.roo/rules/` | `.continue/rules/` | `.agents/skills/` | `.bolt/` | `.cursor/BUGBOT.md`

Claude Code: `claude plugin marketplace add heymegabyte/agent-skills` then `claude plugin install claude-skills@claude-skills`
Codex, Gemini and OpenCode: Use the checkout’s `.agents/skills/` directory. See [installation](README.md#install).
npm: `npm i @heymegabyte/agent-skills`
For material work, follow the repository’s `rules/evidence-gated-autonomous-orchestration.md` for ownership, authorization and verification.

<!-- EMDASH:POLICY:BEGIN id="operational-prompt-hydration" version="1.6.0" digest="sha256:0eb902481d733e86770ae77d95ffde6ac71f594cbde7feea8bb48a6e306b77f5" source-revision="0eb902481d733e86770ae77d95ffde6ac71f594c" -->
Split material engineering requests into research-backed briefs guided by repository context and applicable skills. Have a frontier architect compile independently verifiable OpenSpec changes. Give each change one owner through verification. Dispatch ready changes concurrently within approved capacity, using OpenCode with DeepSeek through LiteLLM where suitable and recording provider exceptions. During intake and implementation, inspect current context for reusable code and evidence-backed improvements, and record them in OpenSpec. Put any code an instantaneous SaaS generator could reuse in theme.tools by default, keeping product repositories thin around domain-specific composition. Extract verified host configuration, provisioning, and security posture improvements to install.doctor. Put transferable agent procedures and prompt policy in heymegabyte/agent-skills. Route other domain-specific improvements to the repository that owns the capability, and migrate affected consumers under existing authorization. Verify integrated results, update documentation and consumers, and deliver authorized changes. Refresh evidence until no justified in-scope work remains and preserve resumable state. Use exact source and tests for implementation facts and OpenSpec for requirements. Use direct reads for literals, scoped Codebase Memory plus current source for relationships, local Context Mode for substantial evidence, and screenshots for visual review. Use qualified RTK filtering for eligible human-readable shell output. Keep structured, byte-sensitive, and decision-critical evidence raw. Follow emitted `rtk recall <hash>` before rerunning, and use `rtk bypass` for deliberate raw execution.

The policy is projected only through supported user-controlled repository, global, plugin, harness, coordinator, and worker surfaces. It never claims to replace provider-controlled system or developer instructions. Explicit user corrections, platform constraints, authorization boundaries, and higher-priority instructions remain controlling.
<!-- EMDASH:POLICY:END -->

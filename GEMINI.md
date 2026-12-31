# Emdash Skills for Gemini

**Staged work remains open.** Keep each planned item active through authorized activation, connection to its real consumer and verification of the live result. Improve the app beyond the first working path by closing material workflow gaps and testing failure and recovery. If blocked, pursue safe alternatives and finish independent work. Report the exact blocker, evidence and next action. Preserve access, rollout and safety limits.

## Shared provider contract

Follow the active client's role in `rules/agent-provider-policy.md`. Claude leads architecture and integration, Codex provides independent review and verification, Gemini handles long-context and visual review, and OpenCode with DeepSeek implements bounded ready changes. Apply the shared engineering guidance in this checkout’s `CLAUDE.md` if it is not already loaded. Use `_router.md` to select skills and `rules/openspec-change-ownership.md` for substantial changes. Keep permissions, authentication, hooks, model choices and plugin-only capabilities native to each client. Use available equivalents within authorization and record missing capabilities. Work within user authorization and platform constraints. A review request alone does not authorize publishing. See [client discovery](CONVENTIONS.md#project-instruction-discovery).

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks. See `docs/paperclip-links.md` for validation and reconciliation.

Spend most of the effort building and improving the product. Try the changed behavior directly. Expand testing for concrete risks, failures, explicit requests or required gates. Once the outcome is clear, skip optional reruns and move to the next useful change in scope or finish.

Inspect Gemini CLI context with `/memory show`. For Antigravity, check `agy` separately. A signed-in session alone cannot confirm loaded rules.

Keep GitHub Actions disabled by default. Run checks and releases independently of Actions. Reserve workflow_dispatch for explicit one-off AI commands, parallel where independent. Follow control-plane/FLEET.md and rules/infisical-profile-topology.md.

Review temporary tabs, windows, programs, processes and services before opening more, every 15 minutes and at closeout. Clean up only verified idle task-owned resources. See `~/.agentskills/rules/always.md` under Periodic resource cleanup.

## Role (this harness = Gemini)

Gemini focuses on long-context research, cross-repository review and visual QA. Follow the assigned role and OpenSpec authority in `rules/agent-provider-policy.md`.

Load CONVENTIONS.md for stack defaults. Load _router.md for skill routing.
23 categories, 152 reference docs, 55 agents.

## Stack

CF Workers + Hono | React 19 + Vite + ui.theme.tools (`@theme.tools/ui` — exclusive component system for ALL sites, apps, dashboards, admin consoles, calendars, and portals; NO Angular / NO Spartan UI) | D1/Neon | Drizzle v1-rc | Better Auth | Stripe + Link (default) · Square on request | Inngest | Amazon SES | Bun | Playwright v1.63+ | PostHog | Sentry

## Rules

- **OpenSpec Change Ownership — Plan & Decompose Early (`rules/openspec-change-ownership.md`)**: Before substantial implementation, map authorized work into coherent **OpenSpec changes** (one outcome · bounded scope · acceptance · dependencies · verification; small enough for one agent). Each active change has exactly ONE owning agent instance that directly performs EVERY subtask — design, code, tests, docs, fixes, artifact upkeep, completion verification; NEVER split one change's checklist across agents (a reviewer reports, the owner fixes). **Parallelize ACROSS changes, not within one** — to add implementers, split into more changes (the dispatch unit is the whole change, owned end-to-end). On discovering a concrete high-value improvement at ANY phase, immediately preserve it in OpenSpec with real content (problem · evidence · benefit · scope · priority · deps · acceptance), updating the matching change or opening a scoped proposal routed to its owner; capturing a proposal ≠ authorization to build it.
- **Atomic `Commit → Push → Publish (Live Deploy + CDN Purge) → Live Edge Verify` Mandate**: For authorized site, worker, or app releases, build, commit, push to `origin/main`, **publish/deploy live (`pnpm deploy` / `npx wrangler deploy`)**, purge the Cloudflare CDN cache, and verify the live production domain (`https://<domain>/`, `/api/health`, `/og.png`, `/favicon.svg`, `/apple-touch-icon.png`) in the same turn. Never treat `git push` alone as completion without publishing live.
- **Hydration and OpenSpec delivery.** Follow [the parallel delivery workflow](rules/parallel-multi-swarm-orchestration.md) for material engineering work.
- **Dogfood Principle (`@theme.tools#main`) & Canonical Brand Logo Registry**:
  - **`voice.build`**: `/logos/10-sovereign-voice-crown-signature-ideogram.png` (`/favicon.svg`, `/apple-touch-icon.png`, `home.megabyte.space` `/icons/voice-build.png`).
  - **`qubes.cloud`**: `/logos/10-sovereign-voice-crown-signature-ideogram.png` (`10-sovereign-qubes-crown-signature-ideogram.png`, `/favicon.svg`, `/apple-touch-icon.png`, `home.megabyte.space` `/icons/qubes-cloud.png`).
  - **`publish.engineer`**: `/logos/08-sacred-folio-lissajous.png` (`/favicon.svg`, `/apple-touch-icon.png`, `home.megabyte.space` `/icons/publish-engineer.png`).
  - **`post.vision`**: `/logos/06-chronos-timeline-horizon-ideogram.png` (`/favicon.svg`, `/apple-touch-icon.png`, `home.megabyte.space` `/icons/post-vision.png`).
  - **`template.company`**: `/logos/05-titanium-company-foundry-ideogram.png` (`05-titanium-company-foundry-transparent.png`, `/favicon.svg`, `/apple-touch-icon.png`, `home.megabyte.space` `/icons/template-company.png`).
  - **`status.charity`**: `/logos/06-verifiable-altruism-spectrogram-ideogram.png` (`06-verifiable-altruism-spectrogram-transparent.png`, `/favicon.svg`, `/apple-touch-icon.png`, `home.megabyte.space` `/icons/status-charity.png`).
  - **`questionl.ink`**: `/logos/08-sacred-dialectic-lissajous-ideogram.png` (`08-sacred-dialectic-lissajous-transparent.png`, recolored to the website's `#060610` canvas, `#0B0B18` card, `#00E5FF` cyan, and `#7C3AED` violet OKLCH palette with zero pink/magenta; Question-Mark Equalizer Waveform icon from Edition 10 adapted to `#060610`/`#00E5FF`/`#7C3AED` with Lissajous orbital rings for `/favicon.svg`, `/apple-touch-icon.png`, `/android-chrome-192x192.png`, `/android-chrome-512x512.png`, `/icon-192.png`, `/icon-512.png`, and `home.megabyte.space` `/icons/question-link.png` — used ONLY for the app icon & favicon, while the navbar displays only the `QUESTIONL.INK` wordmark without the icon; and `1200x630` `/og.png` & `/featured-image.png` with `"Train repositories by answering questions"`).
  - **`radiant.website`**: `/logos/06-chromatic-raytrace-spectrogram-ideogram.png` (square horizontal-line gradient spectrogram `/favicon.svg` & `/apple-touch-icon.png`, and `home.megabyte.space` `/icons/radiant-website.png`).
  - **Post-Crowning Dashboard Hygiene (Remove 10-Edition Logo Studio Once Crowned)**: When a project's official logo has been crowned from the 10-edition Codex+Ideogram exploration suite (e.g., `08-sacred-dialectic-lissajous-ideogram.png` for `questionl.ink`), remove the 10-edition Coming Soon Logo Studio / edition switcher / scope-trainer marketing block from below the live application dashboard (`/`) so the production app dashboard only shows its core functional UI (navbar + user pages / get-started prompts).
- TypeScript strict, never `any`, prefer `interface` over `type`
- Hono inline handlers for RPC type inference
- Zod validation on all inputs
- TDD: failing test first, Playwright 6 breakpoints
- Dark-first design, #060610 bg, #00E5FF accent
- For authorized releases, deploy to CF Workers and purge the CDN after every deploy

See CONVENTIONS.md for full patterns.
For material work, follow the repository’s `rules/evidence-gated-autonomous-orchestration.md` for ownership, authorization and verification.

<!-- EMDASH:POLICY:BEGIN id="operational-prompt-hydration" version="1.6.0" digest="sha256:0eb902481d733e86770ae77d95ffde6ac71f594cbde7feea8bb48a6e306b77f5" source-revision="0eb902481d733e86770ae77d95ffde6ac71f594c" -->
Split material engineering requests into research-backed briefs guided by repository context and applicable skills. Have a frontier architect compile independently verifiable OpenSpec changes. Give each change one owner through verification. Dispatch ready changes concurrently within approved capacity, using OpenCode with DeepSeek through LiteLLM where suitable and recording provider exceptions. During intake and implementation, inspect current context for reusable code and evidence-backed improvements, and record them in OpenSpec. Put any code an instantaneous SaaS generator could reuse in theme.tools by default, keeping product repositories thin around domain-specific composition. Extract verified host configuration, provisioning, and security posture improvements to install.doctor. Put transferable agent procedures and prompt policy in heymegabyte/agent-skills. Route other domain-specific improvements to the repository that owns the capability, and migrate affected consumers under existing authorization. Verify integrated results, update documentation and consumers, and deliver authorized changes. Refresh evidence until no justified in-scope work remains and preserve resumable state. Use exact source and tests for implementation facts and OpenSpec for requirements. Use direct reads for literals, scoped Codebase Memory plus current source for relationships, local Context Mode for substantial evidence, and screenshots for visual review. Use qualified RTK filtering for eligible human-readable shell output. Keep structured, byte-sensitive, and decision-critical evidence raw. Follow emitted `rtk recall <hash>` before rerunning, and use `rtk bypass` for deliberate raw execution.

The policy is projected only through supported user-controlled repository, global, plugin, harness, coordinator, and worker surfaces. It never claims to replace provider-controlled system or developer instructions. Explicit user corrections, platform constraints, authorization boundaries, and higher-priority instructions remain controlling.
<!-- EMDASH:POLICY:END -->

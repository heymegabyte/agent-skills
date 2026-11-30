# Emdash Skills for Codex

## Role (this harness = Codex)

Codex's lane in the fleet: independent heavy researcher, architecture challenger & OpenSpec critic, adversarial reviewer, QA/verification, and system/ops + Paperclip coordination. Delegate throughput-safe implementation to OpenCode/DeepSeek; spend Codex on frontier judgment and independent review. Full role contract + provider boundaries: `rules/agent-provider-policy.md`.

Load CONVENTIONS.md for stack defaults. Load _router.md for skill routing.
23 categories, 151 reference docs, 55 agents.

## Stack

CF Workers + Hono | React 19 + Vite + ui.theme.tools (`@theme.tools/ui` — exclusive component system for ALL sites, apps, dashboards, admin consoles, calendars, and portals; NO Angular / NO Spartan UI) | D1/Neon | Drizzle v1-rc | Better Auth | Stripe + Link (default) · Square on request | Inngest | Amazon SES | Bun | Playwright v1.63+ | PostHog | Sentry

## Rules

- TypeScript strict, never `any`, prefer `interface` over `type`
- Hono inline handlers for RPC type inference
- Zod validation on all inputs
- TDD: failing test first, Playwright 6 breakpoints
- Dark-first design, #060610 bg, #00E5FF accent
- Deploy to CF Workers, purge CDN after every deploy

See CONVENTIONS.md for full patterns.
<!-- EMDASH:POLICY:BEGIN id="operational-prompt-hydration" version="1.4.0" digest="sha256:22d664a464038c5ca71c1ae8005b7fc49e910a2df5919522b3bc23c33b708b21" source-revision="22d664a464038c5ca71c1ae8005b7fc49e910a2d" -->
Split material engineering requests into research-backed briefs guided by repository context and applicable skills. Have a frontier architect compile independently verifiable OpenSpec changes. Give each change one owner through verification. Dispatch ready changes concurrently within approved capacity, using OpenCode with DeepSeek through LiteLLM where suitable and recording provider exceptions. During implementation, capture and admit justified improvements in OpenSpec, and route reusable application code, host configuration, and agent procedures to theme.tools, install.doctor, and agent-skills respectively. Verify integrated results, update documentation and consumers, and deliver authorized changes. Refresh evidence until no justified in-scope work remains and preserve resumable state. Use qualified RTK filtering for eligible human-readable shell output. Keep structured, byte-sensitive, and decision-critical evidence raw. Follow emitted `rtk recall <hash>` before rerunning, and use `rtk bypass` for deliberate raw execution.

The policy is projected only through supported user-controlled repository, global, plugin, harness, coordinator, and worker surfaces. It never claims to replace provider-controlled system or developer instructions. Explicit user corrections, platform constraints, authorization boundaries, and higher-priority instructions remain controlling.
<!-- EMDASH:POLICY:END -->

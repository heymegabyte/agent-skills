---
name: "site-generation"
description: "Use when generating a site from business data, adapting a template or expanding a local page set. Covers research, assets, Bolt artifacts, React rendering and R2 delivery."
metadata:
  version: "2.0.0"
  updated: "2026-12-14"
  effort: "xhigh"
  model: "claude-opus-4-8"
  context: "fork"
license: "Rutgers"
compatibility: "Claude Code >=2.0.0, Agent Skills >=1.0.0"
submodules:
  - bolt-artifact-protocol.md
  - build-breaking-rules.md
  - build-prompts.md
  - domain-features.md
  - homepage-block-library.md
  - local-seo.md
  - media-acquisition.md
  - non-technical-owner-onboarding.md
  - page-set-expansion.md
  - pseo-templates.md
  - quality-gates.md
  - research-pipeline.md
  - small-business-mode.md
  - source-fidelity-loop.md
  - template-improvements-100.md
  - template-system.md
priority: 3
pack: "website-build"
stage: stable
triggers:
  - "site generation"
  - "bolt artifact"
  - "boltArtifact"
paths:
  - "org:website_build"
---

# 15 — Site Generation

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- budget: ~2900 -->

Run the end-to-end AI website generation pipeline: research→media→Bolt artifact emission→R2 upload→D1 status for all business types.

> Use [image generation](https://developers.openai.com/api/docs/models/gpt-image-2) for artwork. Follow the [visual inspection loop](../07-quality-and-verification/visual-inspection-loop.md) for internal critique and the [provider policy](../rules/agent-provider-policy.md) for billing. Missing or invalid review evidence leaves the gate incomplete.

## Submodules

- **research-pipeline** and **media-acquisition** — verify business facts, rights, source dates and media suitability.
- **build-prompts**, **domain-features** and **template-system** — select routes and compose React + Vite + Tailwind with `@theme.tools/ui`.
- **local-seo** — verify location information, citations and neutral review invitations. Give all customers the same review options.
- **bolt-artifact-protocol** — check the ordered envelope against the actual runtime before execution.
- **Blog import** — preserve source facts, quotes and length. Validate typed blocks and deduplicate media. Consult the [editorial workflow](build-prompts.md).
- **quality-gates** — check static files using `validate-assets.mjs`. Verify redirects and remote resources on the target release.

## Dual-Template Architecture (TWO REPOS — NEVER CONFUSE)

- **Local Business**: `megabytespace/template.projectsites.dev` — Vite + React + Tailwind + @theme.tools/ui, shared local components and brand tokens. Use for: restaurant, salon, medical, legal, fitness, contractor, retail, etc.
- **SaaS**: `megabytespace/saas-starter` — Hono + D1 + Better Auth + Stripe + Inngest + Amazon SES on CF Workers. Use for: SaaS products, APIs, dev tools, platforms.

### Template selection (from `_form_data.json.category`)

- `restaurant|cafe|salon|spa|medical|dental|legal|fitness|automotive|construction|photography|real_estate|education|financial|retail|pet_services|wedding|church|nonprofit|government` → `template.projectsites.dev`
- `saas|api|platform|devtool|marketplace` → `saas-starter`
- Unknown → check the requested workflows and document the selection

### Auto-sync

Contribute reusable improvements to the owning template within current authority. Verify the consumer against the tested revision.

## Generation Protocol

Model emits ONE `<boltArtifact>` XML envelope with ordered `<boltAction type="file" filePath="…">` and `<boltAction type="shell">` actions. See `bolt-artifact-protocol.md`.

- First action ALWAYS `PLAN.md` (route tree, design-token diff, media count, file count, validators)
- Validate file paths, required outputs and build steps against the executor contract. Review proposed shell actions before execution. Reject out-of-scope writes.
- For container builds verify template revision, lockfile, dependencies and build outputs. For `r2-files` verify the prebuilt assets and deployment manifest.

## Pipeline

1. **Research and media.** Run inline for manual builds. Inventory authorized source pages and media. Record retained, redirected and retired routes, usage rights and unresolved gaps.
2. **Build.** Give the approved generator only required context. Adapt the shared template, preserve meaningful content and map legacy URLs. Check the page plan and locale coverage with `validate-page-set-completeness.mjs`.
3. **Verify.** Apply [quality gates](quality-gates.md). Review all six viewport captures and exercise real journeys. Confirm deployment and asset readback before updating D1 status. Send only authorized notifications.

## Context Files (written before model runs)

- `_research.json` — business profile + hours + phone + address + reviews + geo
- `_brand.json` — colors + fonts + personality + logo URL + color_source
- `_citations.json` — APA 7th bibliography keyed by refId per `citations.md`
- `_scraped_content.json` — all pages by URL
- `_assets.json` — image manifest w/ metadata
- `_image_profiles.json` — store image hashes, measured colors, reviewer evidence and page-specific placement scores.
- `_videos.json` — YouTube/Pexels embed URLs + metadata
- `_places.json` — permitted Places references and attribution. Respect provider storage limits
- `_form_data.json` — user-submitted from `/create`
- `_domain_features.json` — category-specific feature requirements

## Build Rules (NON-NEGOTIABLE)

### Blog architecture

- Never ship a hardcoded standalone blog HTML page or a product-local replacement for the shared editorial system.
- Test React + Vite routes with Vitest. Use `@theme.tools/blog` and `@theme.tools/ui` through their verified exports. Keep shared component logic upstream.

### Images

- Inventory every source asset. Publish only licensed, relevant selections. Record exclusions, missing required slots and replacement decisions.
- Plan six homepage images and four per subpage. Apply approved project targets without duplication, filler or unapproved spend.
- Use responsive sizes, modern formats and fallbacks. Supply meaningful alternatives for informative images and empty alt for decorative images.
- Confirm redirects for replaced public URLs. Keep originals until migration checks pass.

### Video

- Inventory every source video and embed in `_videos.json` with rights, route, poster, dimensions and caption status. Account for missing or retired media explicitly.
- Verify keyboard controls, required captions, descriptions and transcripts. Respect reduced motion and third-party consent. Check unavailable embeds and poster fallbacks.

### GPT Image 2 Purpose-Craft (per-slot prompts — never generic)

Every AI-generated image brief MUST include: (1) route + section (`/about hero`); (2) page topic + intent; (3) brand palette tokens by hex from `_brand.json`; (4) composition + aspect ratio; (5) subject specificity (named noun + modifiers + lighting + lens metaphor); (6) negative prompt (no text, no watermarks, no AI artifacts, no extra fingers, no logos).

Build `_image_briefs.json` per site BEFORE generation — one brief per slot, reused across fallback chain (GPT Image 2 → Ideogram → Recraft). Generic "create a hero image" = fail; discarded + brief regenerated.

### Per-Route SEO

Supply each public route's title, description, canonical URL, social previews and accurate structured data through route metadata and `<HeadContent />`. Verify initial HTML with `validate-route-metadata.mjs`, then compare direct loads and client navigation.

### Font-Flash Mitigation

Render text immediately using a suitable fallback and `font-display: swap` or `optional`. Preload only critical fonts. Test blocked fonts and disabled JavaScript for readable content and layout stability.

### Hero Context Match

Check each hero against the actual page topic, approved subject and responsive crops. Record visual evidence and replace unrelated imagery. Recheck the page against the 9/10 visual gate.

### Empty-Config Widgets

Use only public values in `VITE_*`. Omit unconfigured optional widgets. If required verification is unavailable, explain the failure and block the dependent operation. Validate Turnstile tokens through Siteverify on the server.

### Post-Deploy Parallel Scan (BOTH scripts required — deploy not verified without both)

- From the trusted consuming project, supply an explicit origin and a JSON array of planned public paths to both `check-routes.sh` and `scan-assets.mjs`. Include all posts and translations.
- Follow the [release checks](build-prompts.md#public-page-verification). Confirm the expected revision, redirects, page content and journeys independently.

### Design

- Preserve approved branding in shared components. Verify hover, focus, keyboard access and reduced motion.
- Keep native fragment links and readable content when animations or JavaScript fail.

### Content

- Reconcile all imported posts, events, news and bios. Preserve authorized source facts and length, flag gaps and avoid filler.
- For new articles follow `skills/blog-publishing/SKILL.md`. Require 2,000 substantive editorial words, about 12 visuals, a live or valid cached DataForSEO brief, claim-level citations and the 12-check release gate.
- Verify each post route, index and declared feed. Check map links, `tel:` and `mailto:` destinations against confirmed contact details.

## See submodules for: research-pipeline, media-acquisition, build-prompts, quality-gates, domain-features, template-system, local-seo, bolt-artifact-protocol, page-set-expansion, source-fidelity-loop, build-breaking-rules.

## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate

- **Domain Swarm Directive**: Decompose multi-page site generation, pSEO route matrices, local-SEO schemas, and `@theme.tools/*` block composition into disjoint OpenSpec DAG shards executed concurrently by `opencode` (DeepSeek) worker swarms.
- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Architecture and verification**: Route material decisions through `rules/evidence-gated-autonomous-orchestration.md`. Its conference and risk gates govern provider selection and independence.
- **Reuse review**: Review reuse during implementation under `control-plane/RUNTIME.md`. Capture cited proposals for application code in `theme.tools`, host configuration in `install.doctor`, and agent guidance in `agent-skills`. Submit authorized findings to same-run OpenSpec admission.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.

## Theme.tools ecosystem contract (required)

Before implementation, load `rules/theme-tools-skill-integration.md` from the agent-skills repository and the entry for this skill in `config/theme-tools-skill-map.json`. Apply catalog-first reuse, upstream contribution, thin-consumer adoption, UI-first theme.tools implementation and test-driven verification, and `@theme.tools/telemetry` routing proportionally to this task.

- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.

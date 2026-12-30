---
name: "brand-and-content-system"
description: "Use when defining a brand, rebuilding an existing site or writing copy, calls to action and trust pages. Connects brand evidence, DESIGN.md, voice, structured data and page content."
metadata:
  version: "2.1.0"
  updated: "2026-12-14"
  effort: "medium"
  model: "haiku"
license: "Rutgers"
compatibility: "Claude Code >=2.0.0, Agent Skills >=1.0.0"
submodules:
  - ai-search-geo.md
  - build-breaking-rules.md
  - documentation-and-codebase-hygiene.md
  - email-templates.md
  - grammar-audit.md
  - per-route-metadata.md
  - seo-and-keywords.md
  - social-automation.md
priority: 3
pack: "content"
stage: stable
triggers:
  - "brand"
  - "content"
  - "copy"
paths:
  - "org:website_build"
---

# 09 — Brand and Content System

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- budget: ~3300 -->

Use approved artwork, source pages and customer evidence to define the brand’s visual language, copy and publishing checks.

## Shared blog implementation boundary

- Build React + Vite routes with `@theme.tools/blog` and `@theme.tools/ui`. Verify installed package names and exports, then test with Vitest.
- Keep content, tokens, routes and thin adapters in the consumer. Test reusable UI upstream in `theme.tools`.

> Use the [visual inspection loop](../07-quality-and-verification/visual-inspection-loop.md) for critique. Measure colors and geometry directly. Use image generation only for authorized new artwork.

## Brian's Brand Voice

These examples describe Megabyte Labs. Verify current offers, channels, contacts and rates before publishing. Client work follows its own approved brief.

- Slogans: "Open-Source Wizardry. 100% Wizardry. 0% Robes." / "Often imitated, never duplicated."
- Newsletter: "Lab Insights Journal" | Handle: @HeyMegabyte | Email: hey@megabyte.space / brian@megabyte.space
- Tone: professional but irreverent, "Hey" not "Hi", first-person Megabyte Labs
- Always "cross-platform" + "open-source" | Install Doctor: "single command" / "one-liner"
- Hero: "[Topic] **Innovation**" | Footer CTA: "Let's Talk" | Rates: $140/hr ($70 nonprofit), $100/mo WordPress
- Social: all platforms, "Megabyte Minis" YouTube, Dev.to, Patreon
- Psychology: reciprocity (teach), social proof near CTAs, authority (depth/numbers), unity ("we/us"), Peak-End Rule

## Brand Extraction (Rebuilds)

1. **Collect evidence.** Preserve the approved artwork, brand kit, source URL and dated Playwright captures. Record the route, viewport, theme and relevant CSS tokens. Label archived references with their dates.

2. **Measure the palette.** Prefer approved values, then verified CSS and original logo pixels. Convert to sRGB, ignore transparent padding and avoid antialiased edges. Preserve neutrals. Record each sample's source, coordinates and color space.
   - Extract primary, secondary and accent candidates independently from the site and logo. Check disputed results against original artwork. Do not invent colors to complete a palette.
   - With a logo URL or `logo_vision_extraction`, supply an sRGB `_source_logo.png`. Require CIEDE2000 ΔE ≤30 to a top-three alpha-weighted cluster and confidence ≥0.7 for logo extraction. With `source_primary`, also require ΔE ≤5 to it.

3. **Validate roles.** Compare like-for-like colors with the [brand fidelity checks](build-breaking-rules.md). Keep source colors separate from accessible UI variants. Record how the chosen foreground, background and accent work together.

4. **Preserve theme intent.** Compare the active source theme and logo on each intended surface. Follow approved client preferences and check both color schemes where supported.

5. **Check every logo instance.** Inspect the header, footer, splash, hero, menus and overlays at all six viewports. Require 4.5:1 for essential mark details under project policy. WCAG exempts logotype text from SC 1.4.3.
   - Use approved light and dark assets or a contrasting backing plate. Select by the actual container theme. Never redraw a mark to fix contrast.
   - Preserve accessible link names and check keyboard focus independently.

6. **Verify typography and motifs.** Wait for fonts to load. Inspect computed family, size, weight and tracking, then verify rendered fonts and license. Keep visual guesses provisional. Use only approved icon assets or source crops that retain the original colors.

7. **Logo singularity.** Render one approved logo asset per container. Check initial and hydrated markup, including alternate themes. Treat an SVG with internal paths as one mark.

8. **Logo quality.** Use Skill 12 for new artwork. Inspect the mark from 16 to 512 pixels. Record the project rating against the 7/10 floor and retain evidence of actual legibility.

9. **Audit.** Run `validate-brand-colors.mjs` from Skill 15 against the build. Check typography, tone and message separately.

## Brand Extraction from Physical Assets (LOCAL BUSINESS — NO WEBSITE)

- Start with owner-provided vector files, business cards and authorized storefront photographs. Record the origin, usage permission and capture date.
- If using Places or Street View, follow the service's terms for display, attribution, storage and permitted use. Prefer owner-supplied images for analysis.
- Ask an authorized reviewer to transcribe visible sign text and describe the mark. Verify spelling, location and phone against business records. Redact private details before sharing.
- Sample the sign and card independently. Tag each estimate with `color_source` and document glare, lighting, white balance and print uncertainty.
- Confirm colors and fonts against an approved reference. If none exists, propose a labeled palette and licensed substitute for review.

## Brand Inference (New Products)

- Dev tool → technical/dark/monospace | SaaS → professional/clean/cards | Agency → confident/bold
- E-commerce → friendly/product-focused | Nonprofit → warm/impact imagery | API → technical/docs-forward
- Emdash defaults (NOT for clients): `#00E5FF`, `#50AAE3`, `#060610`. Sora / Space Grotesk / JetBrains Mono.

## Anti-AI-Slop Detection (MANDATORY SCAN)

**Banned copy words:** `delve | leverage | unleash | revolutionize | best-in-class | cutting-edge | discover | innovative | seamless | robust | synergy | elevate | empower | transformative`

**Banned patterns:** "Welcome to" | "Discover [product]" | vague aspirational headlines | hedging ("may help you," "can potentially") | generic superlatives

**Banned design tells:** Inter as sole font | purple-blue gradients | uniform 16px border-radius everywhere | centered everything | Hero/Lucide as sole icon set | abstract 3D blobs | uniform fade-in on all elements | plastic AI stock photos

Rewrite generic promises as verifiable outcomes. Preserve exact product names, attributed quotations and genuine uncertainty.

## Copy System

- Headlines — benefit-first, specific, numbers, max 8 words
- Subheadings — expand promise, 15-25 words
- Body — one idea/paragraph, 2-4 sentences, active, concrete, benefit-oriented
- CTAs — specific action verb first, gradient primary + ghost secondary, above fold + page end
- Never: "Click here" | "Submit" | "Learn more"
- Personality mapping — Expert → precise industry terms | Direct → short declarative | Pragmatic → outcomes/implementation
- Vocabulary: always-use / never-use / prefer-over lists | max sentence: 25 words
- Review passive constructions, vague qualifiers and punctuation monthly. Preserve necessary conditions and exceptions.

## Microcopy System

- Explain the problem and recovery step next to the affected field. Preserve valid entries and associate the message with its label.
- Label actions by result. In an empty state, offer a first step or a way to clear filters.
- Announce asynchronous progress accessibly. Confirm success after persistence and explain how to check an uncertain payment before retrying.

## Machine-Readable Brand Documentation

- **DESIGN.md** (6 sections): 1. Visual Theme | 2. Color Palette (hex + role) | 3. Typography (family + scale + weight) | 4. Spacing + Layout | 5. Components (states + variants + props) | 6. Elevation + Shadows
- **Tokens**: Use the [DTCG exchange format](https://www.designtokens.org/tr/2025.10/format/) where supported. Verify generated CSS variables against the source tokens.

## SEO + Structured Data

### Per-page MUST have

- For indexable routes check the initial HTML, hydrated page and canonical URL. Local targets are a 50–60 character title, 120–156 character description, one H1 and a 1200×630 preview.
- Represent visible entities accurately. Add WebPage where required and only applicable supporting types. Validate every affected template.

### Blog & Reference Editorial Publishing

- Load `skills/blog-publishing/SKILL.md` from the catalog. For new articles require 2,000 substantive editorial words, typically 2,000–3,000+, via `computeSubstantiveWordCount`. Preserve imported article length.
- Verify a live or valid cached DataForSEO v3 brief (`isFixture: false`), about 12 substantive visuals, inline `CitationNode` references and a `BibliographyWidget`.
- Run the 12-check `runQualityAndReleaseGate` on the approved revision. Confirm the assigned slot, released article, index and feed.

### Blog & Reference Editorial Publishing (`@theme-tools/blog` — `skills/blog-publishing/SKILL.md`)

- **2,000–3,000+ Substantive Editorial Words (`D01–D03`, NON-NEGOTIABLE)**: Every newly authored or generated blog / reference article MUST contain **>= 2,000 substantive editorial words** (target **2,000–3,000+ words** via `computeSubstantiveWordCount`, excluding navigation, bibliography, table cells, captions, code blocks, and boilerplate). **Never settle for 600–900 word blog posts.**
- **~12 Substantive Visual Placements (`E01–E30`)**, live DataForSEO v3 capture (`isFixture: false`), claim-level inline `CitationNode` (`[n]`) + `BibliographyWidget`, 3 daily publishing slots (`09:00`, `14:00`, `19:00` ET), and the 12-check `runQualityAndReleaseGate`. Always load [the blog publishing guide](../skills/blog-publishing/SKILL.md) for blog work.

### pSEO 5 page types

- Integration (`/integrations/{tool}`) | Comparison (`/compare/{a}-vs-{b}`) | Use-case (`/for/{audience}`) | Template (`/templates/{type}`) | Location (`/{city}-{service}`)
- Each: unique H1 + meta desc + 1,500–2,000+ unique words + 1 unique image + 3+ internal links + 1+ outbound citation. Never templatize verbatim.

### GEO / AI search

- Consult [AI search guidance](ai-search-geo.md). Give the answer early, qualify claims and identify the responsible author and revision.
- Compare citations and referral traffic against a dated baseline. Schema alone cannot guarantee inclusion.

## Trust Surfaces

- Verify testimonial attribution, permission, disclosures and current accreditation. Link claims to evidence.
- Publish real bios and accountable contact details. Check the site's approved security contact and reporting policy.

## Legal Pages (required)

- Link /privacy, /terms and /accessibility from the footer. Describe actual collection practices, known accessibility limits and the feedback channel.

## See submodules

Use the frontmatter list to locate the corresponding audit, publishing and metadata workflows.

## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate

- **Domain Swarm Directive**: Parallelize independent research, copy and documentation changes after agreeing on brand voice and source requirements.

- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Architecture and verification**: Route material decisions through `rules/evidence-gated-autonomous-orchestration.md`. Its conference and risk gates govern provider selection and independence.
- **Reuse review**: Review reuse during implementation under `control-plane/RUNTIME.md`. Capture cited proposals for application code in `theme.tools`, host configuration in `install.doctor`, and agent guidance in `agent-skills`. Submit authorized findings to same-run OpenSpec admission.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.

## Theme.tools ecosystem contract (required)

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.

Before implementation, load `rules/theme-tools-skill-integration.md` from the agent-skills repository and the entry for this skill in `config/theme-tools-skill-map.json`. Apply catalog-first reuse, upstream contribution, thin-consumer adoption, UI-first theme.tools implementation and test-driven verification, and `@theme.tools/telemetry` routing proportionally to this task.

- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.

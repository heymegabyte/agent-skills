---
name: "media-orchestration"
description: "Use when planning visual assets, producing logos and social cards or preparing video for a page. Covers sourcing, generation, review, compression and delivery budgets."
metadata:
  version: "2.2.0"
  updated: "2026-11-22"
  context: "fork"
  effort: "high"
  model: "sonnet"
license: "Rutgers"
compatibility: "Claude Code >=2.0.0, Agent Skills >=1.0.0"
submodules:
  - 30-ideogram-methods.md
  - ai-video-resolution-cost-policy.md
  - build-breaking-rules.md
  - compression-pipeline.md
  - image-optimization.md
  - image-profiling.md
  - lightbox-classifier.md
  - media-prompts.md
  - notebooklm-pipeline.md
  - og-card-pipeline.md
  - og-image-generation.md
  - social-brand-hex.md
  - technical-diagramming.md
priority: 3
pack: "media"
stage: stable
triggers:
  - "image gen"
  - "dalle"
  - "media"
  - "og image"
  - "video generation"
  - "music video"
paths:
  - "org:website_build"
---

# 12 — Media Orchestration

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- budget: ~2100 -->

Inventory each route and slot in `_media_slots.json`. Record intent, aspect ratio, source, permissions and approved budget. Prefer authorized originals. Use generation only for approved new artwork.

## Submodules

- Plan the brief with [prompts](media-prompts.md), [Ideogram methods](30-ideogram-methods.md) and [technical diagrams](technical-diagramming.md).
- Check [image profiles](image-profiling.md), [lightbox eligibility](lightbox-classifier.md) and [release rules](build-breaking-rules.md).
- Apply [image optimization](image-optimization.md) and [compression](compression-pipeline.md).
- Review [brand colors](social-brand-hex.md), [OG rendering](og-image-generation.md) and [card delivery](og-card-pipeline.md).
- Before ordering a render, check the [resolution and spending policy](ai-video-resolution-cost-policy.md).
- For podcasts, videos and infographics consult the [media pipeline](notebooklm-pipeline.md). Confirm current capabilities and costs first.

## Strategy by Section

Use authorized photography, illustration or video where it clarifies a task. Verify staff and testimonials. Use an approved monogram for a missing portrait. Give informative images meaningful alternatives, decorative images empty alt text and image controls an action name.

## Visual Inspection (MANDATORY)

Follow the [visual inspection loop](../07-quality-and-verification/visual-inspection-loop.md). Check every crop at rendered sizes for focus, artifacts, watermarks, text, color and aspect ratio. Verify protected marks against the original. Reject unsuitable candidates and record why.

## Brian's Style

Use `#00E5FF` and `#7C3AED` on `#060610`. Consider cosmic connections, realistic scenes, squirrels or turtles when appropriate. Keep the composition simple.

## Image Generation

- Confirm [availability](https://developers.openai.com/api/docs/deprecations/), [pricing](https://developers.openai.com/api/docs/pricing/) and rights before a batch.
- Capture real product screenshots on the authorized release with synthetic data.
- Keep private data and unapproved assets out of external requests.

## GPT Image 2 First Slot-Fill (CANONICAL — UNIVERSAL)

After approved originals, prefer authorized generation for creative gaps, then licensed stock. Reconcile pending requests before retrying. Allow at most five attempts per slot within budget. Stop on policy rejection or unknown cost.

## Per-Slot Prompt Mandatory Fields (BUILD-BREAKING — `validate-image-prompts.mjs` + `validate-dalle-slot-fill.mjs`)

Check all six fields for each GPT Image 2 photo brief. Treat validator names as integration references. Verify availability in the consumer and record missing automation.

1. Approved page topic and `topic_intent`.
2. Brand colors from `_brand.json` as inline hex.
3. Composition and slot `aspect`.
4. Specific subject, action and setting.
5. Lens, lighting and depth of field, or equivalent illustration details.
6. Exclusions such as unwanted lettering, artifacts and unapproved logos.

## Fail-CLOSED Auto-Regenerate (BUILD-BREAKING — `validate-no-empty-slots.mjs`)

Require a working asset and recorded topic relevance at or above the slot floor (default 8/10). Record reviewer, source, rationale and candidate hash. Missing evidence blocks required slots. Follow [retry and failure rules](build-breaking-rules.md).

## Logo / Icon / Video / OG

- Use approved vector masters for logos and icons. Check transparent edges, small sizes and maskable safe zones.
- Verify Veo 3.1 availability for approved video. Check captions, transcript, necessary audio descriptions, controls and a static poster under reduced motion.
- Render a branded Satori card per route at 1200×630 and ≤100KB. Version it by content, verify the public image URL and invalidate stale references.

## Stock Photography + Asset Compression + Performance

- Verify license, model permissions and attribution per asset before publication.
- Compare AVIF, WebP and fallback quality at actual display widths. Set intrinsic dimensions and match `srcset` with `sizes`.
- Budget ≤500KB per page for images, ≤200KB each and ≤150KB for a hero. Measure transferred bytes and inspect the selected source.
- Expose the LCP image in initial HTML with `fetchpriority="high"`. Preload only when discovery is late. Match responsive candidates and confirm a single request. Lazy-load offscreen images.

## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate

- **Domain Swarm Directive**: Fan out bespoke SVG technical diagram generation, AVIF/WebP asset optimization, dynamic OG card endpoints, and HyperFrames/Remotion scene composition across parallel `opencode` (DeepSeek) and free-tier media worker swarms.
- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Architecture and verification**: Route material decisions through `rules/evidence-gated-autonomous-orchestration.md`. Its conference and risk gates govern provider selection and independence.
- **Reuse review**: Review reuse during implementation under `control-plane/RUNTIME.md`. Capture cited proposals for application code in `theme.tools`, host configuration in `install.doctor`, and agent guidance in `agent-skills`. Submit authorized findings to same-run OpenSpec admission.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.

## Theme.tools ecosystem contract (required)

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.

Before implementation, load `rules/theme-tools-skill-integration.md` from the agent-skills repository and the entry for this skill in `config/theme-tools-skill-map.json`. Apply catalog-first reuse, upstream contribution, thin-consumer adoption, UI-first theme.tools implementation and test-driven verification, and `@theme.tools/telemetry` routing proportionally to this task.

- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.

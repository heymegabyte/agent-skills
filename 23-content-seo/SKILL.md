---
name: "content-seo"
description: "Use when planning page copy, auditing SEO or preparing structured data for search. Covers metadata, discoverability, content quality and search presentation."
triggers:
  - "content audit"
  - "page copy"
  - "seo"
  - "brand search"
  - "blog"
priority: 2
pack: "content"
stage: stable
---

# Content and SEO

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- budget: ~2100 -->

Use the project targets below for editorial review. Search engines decide whether to crawl, index, rank, cite or display each page. Report measured results separately from checks on the site.

## Brand extraction for rebuilds

- Record the client’s approved logo, color values, font licenses, voice and source dates. Use archived pages as leads when the site is unavailable. Confirm conflicting or outdated assets before adoption.
- Derive candidate colors from the actual artwork and verify against the original site. Keep one logo asset per container. Test each background and light/dark variant. The 4.5:1 logo target is a house standard. [WCAG treats logotypes separately](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).

## Mandatory copy review

- Scan for “delve,” “leverage,” “unleash,” “revolutionize,” “seamless,” “robust,” “synergy,” “elevate,” “empower,” “transformative,” “best-in-class,” “cutting-edge,” “discover” and “innovative.”
- Replace “Welcome to,” “Discover [product],” vague aspirations and unsupported superlatives with an observable outcome. Preserve genuine uncertainty, exact product labels and attributed quotations. Ask whether the founder would actually say it.

## Copy

- Aim for a specific benefit in eight headline words or fewer, 15–25 words per subhead, one idea per paragraph and sentences of at most 25 words. Target Flesch 60+ for English prose and 70+ for microcopy where the sample is meaningful.
- Prefer descriptive verb-first actions of up to three words. Use “Book a visit” or “Download report” where accurate. Place the primary action near the opening and end of a conversion page.
- Explain what happened and how to recover in errors. Offer the first action in empty states. Announce progress and confirm success only after the action completes.

## SEO for every page

- Classify each route as public indexable, intentionally excluded, redirected or private. Protect private pages with access controls. Use the [keyword and audit workflow](../09-brand-and-content-system/seo-and-keywords.md) on public pages.
- Target a unique 50–60 character title, 120–156 character description, one visible H1, correct canonical and a 1200×630 social preview. Check the initial HTML, rendered page and final HTTP status.
- For indexable pages use an accurate WebPage description where the template requires it. Mark up only real entities represented on the page. Do not set a minimum graph size. [Google’s changelog](https://developers.google.com/search/updates) records the retirement of FAQ rich results.
- Verify robots.txt and an XML sitemap of preferred public URLs. Use lastmod only for meaningful changes. Keep llms.txt, humans.txt and security.txt under their individual project requirements.

## Blog and reference publishing

- Load [blog publishing](https://github.com/heymegabyte/agent-skills/blob/main/skills/blog-publishing/SKILL.md) and its editorial-writing, visual-production and DataForSEO references plus requirement-manifest.json from the resolved skill directory. Confirm the installed shared blog package exports.
- Follow its nine stages in order. Review charter and budget, propose 15 topics, check overlap and reserve one, verify the live or valid cached DataForSEO brief, inspect primary evidence, plan visuals, author the Plate document, run the 12-check release gate and assign an approved slot.
- New articles require 2,000 substantive editorial words, usually 2,000–3,000 or more when warranted. Exclude navigation, bibliography, table cells, captions, code, alt text and boilerplate. Preserve imported article length. Resolve thin topics by improving evidence or narrowing the publication plan.
- Plan about 12 substantive visual placements. Link each verifiable claim to an inspected source using the publishing skill’s inline citations and bibliography. Exclude fixture briefs from release. Verify approval against the exact revision.
- Configured sites use 09:00, 14:00 and 19:00 America/New_York slots. Confirm the released article, index and feed. These are local publishing rules. [Google does not prescribe a preferred word count](https://developers.google.com/search/docs/fundamentals/creating-helpful-content).

## Programmatic SEO

- For integration, comparison, use-case, template and location pages, target an original H1 and metadata, 1,500–2,000 or more useful words, one distinct image, three relevant internal links and one authoritative source.
- Require distinct evidence and a useful outcome per URL. Consolidate weak or interchangeable entries. Check for [scaled content abuse and doorway pages](https://developers.google.com/search/docs/essentials/spam-policies) before expanding a collection.

## AI search

- Follow [AI search guidance](../09-brand-and-content-system/ai-search-geo.md). Try an opening answer under 40 words and 40–60 word explanations where useful. Preserve qualifications and cite the source next to the claim.
- Check visible facts against structured data, identify the real author or responsible organization and show meaningful revisions. Record query, provider, time window and observed citations. Report missing data as unknown.

## Truth and citations

- Track sources for all verifiable claims. Apply [citation rules](../rules/citations.md) for long-form APA references and marketing source links. Use the publishing skill’s more specific citation format for blog documents.
- Never invent people, timelines, statistics or testimonials. Confirm attribution, consent and any required disclosures before publishing a quote.

## Reach

- Compare 5–10 peer sites using the same rubric and evidence. The local target is 15% above peers on each dimension. Report actual margins, scale ceilings and unmet goals. Keep this score separate from search positions.
- For US communities use the current applicable [ACS B16001 release](https://api.census.gov/data/2024/acs/acs5/groups/B16001.html). Record geography, vintage, population aged five and older, language categories and uncertainty. The project’s 10% threshold triggers locale planning. Verify grouping and audience needs.
- Publish reviewed locale mirrors at `/{locale}/*` with correct document language, locale-specific canonical URLs and reciprocal [hreflang](https://developers.google.com/search/docs/specialty/international/localized-versions). Check self-references and translated slugs. Use `x-default` for a real fallback. Test navigation and forms in each language.

## Required pages

- Verify footer links to /privacy, /terms, /accessibility and About or Team. Check the actual practices, known limitations, responsible contacts and bios.

## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate

- **Domain Swarm Directive**: Parallelize independent metadata, discovery and editorial changes. Verify shared route data after integration.
- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Architecture and verification**: Route material decisions through `rules/evidence-gated-autonomous-orchestration.md`. Its conference and risk gates govern provider selection and independence.
- **Reuse review**: Review reuse during implementation under `control-plane/RUNTIME.md`. Capture cited proposals for application code in `theme.tools`, host configuration in `install.doctor`, and agent guidance in `agent-skills`. Submit authorized findings to same-run OpenSpec admission.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.

## Theme.tools ecosystem contract (required)

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.

Before implementation, load `rules/theme-tools-skill-integration.md` from the agent-skills repository and the entry for this skill in `config/theme-tools-skill-map.json`. Apply catalog-first reuse, upstream contribution, thin-consumer adoption, UI-first theme.tools implementation and test-driven verification, and `@theme.tools/telemetry` routing proportionally to this task.

- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.

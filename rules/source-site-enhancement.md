---
last_reviewed: 2026-12-21
superseded_by: null
name: "source-site-enhancement"
priority: 3
pack: "website-build"
triggers:
  - "rebuild site"
  - "rebuild website"
  - "rebuild {article} site"
  - "rebuild {article} website"
  - "rebuild {host}.{suffix}"
  - "optimize site"
  - "optimize website"
  - "optimize {article} site"
  - "optimize {article} website"
  - "optimize {host}.{suffix}"
  - "enhance site"
  - "enhance website"
  - "enhance {article} site"
  - "enhance {article} website"
  - "enhance {host}.{suffix}"
  - "modernize site"
  - "modernize website"
  - "modernize {article} site"
  - "modernize {article} website"
  - "modernize {host}.{suffix}"
  - "clone site"
paths:
  - "org:website_build"
---

# Source-Site Enhancement

Apply to authorized website migrations and enhancements. A bare domain or a successful response alone establishes neither scope nor permission. Check ambiguous matches against the requested outcome.

## Output set

- Track every known source URL, its disposition, replacement if any, rationale and verification result.
- Separate proposed content from approved publishable routes. Track each localized URL once.

## Phase 1 — Inventory and classification

1. **`crawler`** — review permitted sources and robots rules before collecting sitemaps, links and authorized exports in `_url_inventory.json`. Record coverage gaps.
2. **`classify`** each URL using its content and purpose.
   - **Keep** useful unique pages and stable URLs. Short content can be essential.
   - **Merge** only equivalent material and redirect to the relevant replacement.
   - **Retire** removed pages without a suitable replacement with HTTP 404 or 410.
   - **Protect** login, account, checkout and administrative flows. Exclude private routes from public capture and preserve required functionality.
3. **`org_type_infer`** via skill 02 (`nonprofit|saas|local|portfolio|gov|church|edu`)
4. **`gap_detect`** — compare with the organization’s page set in `15-site-generation/page-set-expansion.md`. Verify need, authorization and evidence before adding pages.
5. **`jewels_discover`** — org-type-specific high-value absent pages:
   - nonprofit: `/parish-toolkit|/planned-giving|/financials|/annual-report|/donate/refurbish|/ways-to-give|/transcript|/alumni|/press|/testimonials|/partners`
   - saas: `/changelog|/security|/status|/integrations|/customers|/roadmap|/api-docs`
   - local: `/specials|/gallery|/team|/reviews|/insurance|/financing`
   - portfolio: `/now|/uses|/colophon|/reading-list`
6. **`i18n_expand`** per `i18n-by-demographics.md`
7. **`ia_normalize`** — review duplicate candidates and minimize address changes. Retain the original mapping for rollback.

## CRUFT_PATTERNS

- Flag duplicate home routes, CMS IDs, draft suffixes, dated slugs and numbered siblings for inspection.
- Confirm equivalence before merging. A numeric slug or a WordPress asset path can identify required content.
- For a permanent move use a direct 301 or 308 to the matching canonical destination. Check the full chain, final status and content.
- Preserve required query parameters and assets. Test representative unmatched routes and reject loops or unrelated homepage redirects.
- Follow the [site migration checklist](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes).

## JEWEL_RESEARCH (real content, never stub)

- For nonprofit, software, local and portfolio pages, verify primary records, product documentation, public business details or approved work samples.
- Cite claims per `citations.md`. Use authorized public contact details. Withhold unsupported material.
- Use structured data only for relevant visible facts. Include FAQs when real questions and verified answers exist.

## IA_NORMALIZE_RULES

- Choose hierarchy based on user tasks and existing links. Keep legal and contact information discoverable.
- Update internal links, canonicals, sitemap entries and reciprocal locale links together.

## SQUARESPACE_DEDUPE

- Compare the content, canonical tags and routing of CMS aliases before selecting a preferred URL.
- Check that aliases, paginated lists and media still work after deploying the map.

## HARD_GATE_PAGE_COUNT

- Count the distinct approved destination URLs, including localized variants and retained posts.
- Compare expected and observed sets. Equal totals can hide missing or unexpected pages.
- Verify every source disposition separately. List pending, private and excluded routes with reasons.

## SUCCESS_DEFINITION

- Verify approved destinations, redirects and intentional removals on the running release within deployment authority.
- Check rendered content, metadata, links, accessibility, functional journeys and available translations.
- Preserve test results, release identity and rollback mapping. Document unresolved gaps before declaring completion.

## Parallel-agent playbook

- Split independent inventory, locale, organization, asset and brand research by ownership.
- Reconcile the inventory before drafting approved pages or translations. Assign one owner to the final URL map.
- Test redirects against the serving layer. [Workers static asset redirects](https://developers.cloudflare.com/workers/static-assets/redirects/) apply to static responses. Verify Worker-handled routes independently.

## Self-improvement closure

- Compare repeat requests with delivery evidence and capture reproducible gaps in the relevant change.
- Recheck the affected journey after the fix.

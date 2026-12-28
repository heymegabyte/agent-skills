---
name: "research-pipeline"
description: "Verify business identity, source rights, web and PDF evidence, brand assets, publication links, locales and retained routes before site generation."
updated: "2026-12-14"
---

# Research pipeline

- Start with the authorized site, owner records, service area, research budget and publication permissions. Record unknowns and conflicting sources before building.
- Use the approved ProjectSites workflow and shared research tools. Run bounded retrieval on Workers and route rendering or document processing to supported runtimes. Verify limits and prices before dispatch.
- Write permitted research records in the private project root. Keep originals, personal details, provider responses and credentials out of public output. Give downstream steps only approved fields and reference IDs.

## Phase 0a — Resolve the business

- Match the organization and branch using the owner’s domain, public name, location or service area and telephone. Preserve distinct branches. Ask the owner to resolve ambiguous matches.
- Where entitled, send a POST to [Places Text Search](https://developers.google.com/maps/documentation/places/web-service/text-search) at `https://places.googleapis.com/v1/places:searchText`. Supply `textQuery` and a narrow `X-Goog-FieldMask` such as `places.id,places.displayName,places.formattedAddress`.
- For the confirmed place, request [Place Details](https://developers.google.com/maps/documentation/places/web-service/place-details) at `GET https://places.googleapis.com/v1/places/{PLACE_ID}`. Use unprefixed fields such as `displayName,websiteUri,businessStatus`. The `name` field is a resource identifier.
- Request hours, phone, category, coordinates, price, ratings, reviews and photos only when needed. Estimate requests and the highest applicable field tier. Reconcile completed calls and costs before retrying.
- Respect [Places attribution and storage restrictions](https://developers.google.com/maps/documentation/places/web-service/policies). Keep the place ID where appropriate. Obtain reusable facts independently from the owner. Exclude provider photos, reviews and Street View captures from automatic R2 imports.

### Alternatives and competitor review

- Use licensed Yelp or Foursquare search and approved business profiles as leads. Check applicable attribution and usage terms. Confirm any accreditation from the issuing organization.
- For competitors, define the market and service area first. Use approved sources or budgeted [Nearby Search](https://developers.google.com/maps/documentation/places/web-service/nearby-search) with a documented type and radius.
- Compare like offerings, dates and review populations. Record gaps, selection bias and the source behind each comparison. Omit unsupported rankings and claims of superiority.

## Phase 0b — Inventory the source site

- Check authorization, crawl instructions and the agreed request budget. Begin with the homepage and any owner export. Inspect robots declarations, sitemap indexes, feeds, navigation, pagination, footers and linked documents.
- Follow authorized child sitemaps with an XML parser. Keep page locations separate from video and image locations. Preserve source URLs, meaningful query variants and final destinations before normalization.
- Use Workers `HTMLRewriter` for static content and approved Browser Run sessions for rendered routes. Compare visible content, headings, media, links, schema, metadata and article archives. Flag unresolved rendering and truncated batches.
- Store authorized extracts by original URL in `_scraped_content.json` with capture time, status, canonical, final URL and rights. Maintain `sitemap_urls` and `_original_urls` arrays. Reconcile counts against the owner export.
- Classify each page in `_url_inventory.json` with `url` and `classification` of `keep`, `301`, `merge` or `drop`. Document targets and decisions. Test preserved pages, redirects and intentional retirements on the release.
- Use [media acquisition](media-acquisition.md) for reuse rights and asset selection. Keep failed retrievals visible until resolved or explicitly excluded.

## Phase 0c — Verify public profiles

- Start from approved handles and official links to LinkedIn, Facebook, Instagram, X, YouTube, TikTok, Pinterest and directories. Inspect the final profile and confirm identity using domain, location and reciprocal evidence.
- Record the reviewed URL, date, reviewer and decision. A successful HTTP response can lead to a login page or unrelated account. Withhold unverified links, including structured `sameAs` values.

## Phase 0d — Establish the brand

- Compare the approved kit, licensed logo and current rendered header, navigation, buttons and accents. Record a source for each role. Check Brandfetch and Logo.dev results against owner evidence before reuse.
- Preserve original bytes where permitted. For `logo.original_url`, `logo.original_icon_url` or `logo_vision_extraction`, prepare `_source_logo.png` in sRGB. Sample visible pixels and compare clusters to approved colors.
- Record `confidence` between 0.7 and 1 for verified logo extraction. Resolve discrepancies before choosing the primary color. Keep extracted colors distinct from adjusted foreground and background tokens.
- If the business lacks assets, request approved originals or offer a provisional palette with `color_source` set to `fallback_default` and a warning. Avoid inferring brand colors from an industry, storefront or business name.
- Check foreground contrast on actual backgrounds. Record exact font names, weights and licenses. Use `source: "extracted"` for all extracted roles or `heading_source`, `body_source` and `logo_source` individually.

### `_brand.json`

Synthetic owner palette with fonts identified on the source site.

```json
{
  "primary": "#8B1A2B",
  "secondary": "#1A1A2E",
  "accent": "#E8B931",
  "color_source": "owner_kit",
  "fonts": { "heading": "Playfair Display", "body": "Inter", "source": "extracted" }
}
```

## Phase 0e — Review evidence

- Record each claim’s value, unit, period, scope, origin, excerpt or page, date, retrieval time, publication rights and stable `refId`. Retain competing records until a reviewer resolves the disagreement.
- Use [citation policy](../rules/citations.md) for publication confidence. One reliable source scores 0.70. At least two independent, corroborating sources are needed for 0.85 or higher. Treat self-reports and anecdotes below 0.50 as warnings.
- Trace syndication to its original source. A generated summary adds no independent evidence. Withhold unsupported claims regardless of scoring and verify time-sensitive details immediately before release.
- Flag missing public contacts, service area, booking destination, hours, media rights and unresolved citations. Distinguish unavailable, inapplicable and awaiting confirmation. Hold affected required sections.

### Phase 0e2 — Resolve publication links

- Extract title, authors, venue, date, edition, DOI, PMID or arXiv ID from the original citation. Check the publisher, [Crossref](https://www.crossref.org/documentation/retrieve-metadata/rest-api/), [PubMed](https://pubmed.ncbi.nlm.nih.gov/help/) or [arXiv](https://info.arxiv.org/help/api/user-manual.html) as appropriate.
- Compare title, authors, version, publication year and venue at the resolved destination. Check amendments and withdrawal notices. Distinguish a preprint from the final publication and an abstract from full text.
- Save verified metadata, `deeplink_url`, `deeplink_source`, `citation_apa`, approved summary and reference ID in `_research.json.publications`. Prefer a verified `https://doi.org/` URL when available. Hold unresolved required cards.
- Link the work title directly. Keep any venue link separate. Label restricted access honestly and avoid nested interactive controls. Replace citation-only stubs with verified redirects.
- For Cloudflare static assets, a rule has three parts such as `/portfolio/json-standard https://www.rfc-editor.org/rfc/rfc8259.html 301` in `_redirects`. Handle Worker-owned routes in the Worker. Verify status, Location and final content.

### Phase 0e3 — Extract approved PDF facts

- Reconcile every linked PDF with `_pdf_facts.json` by URL. Record retrieval status, revision, rights and exclusions. Extract text with layout preserved, use OCR for scans and compare reading order, tables, names and numbers to the page.
- For CVs, capture approved education, appointments, awards, grants, teaching, memberships, service, publications and skills with page references. Keep private contact details out of public biographies.
- For brochures and menus, verify services, sections, pricing, currency and validity. For reports, record the reporting period, programs, units and financial context. Check the source before using any extracted assertion.
- Confirm timeline details with the responsible institution and link verified events. Use a chronological list and labeled disclosure controls. Test keyboard operation, focus, text contrast and reduced motion.
- Share the approved subset relevant to each content brief. Confirm high-impact assertions manually. Unreadable or missing required records remain open.

### Phase 0e4 — Plan languages and routes

- Follow the [demographics rule](../rules/i18n-by-demographics.md). Use the appropriate official service-area dataset. For the US, check the current ACS five-year B16001 variable definitions, geography, estimate quality and margins of error.
- As a worked definition, [2024 B16001](https://api.census.gov/data/2024/acs/acs5/groups/B16001.html) uses `B16001_003E / B16001_001E` for Spanish spoken at home among residents aged five and over. Confirm a positive denominator and valid estimates. English proficiency has separate rows.
- Use matching, non-overlapping geographies. Document limitations of ZIP approximations. Never infer a visitor’s language from a name, ethnicity or postal code.
- Automatic mirrors require an eligible local organization, defined physical service area, at least 10% community language share and owner-confirmed `has_bilingual_staff: true`. Review the separate metro signal with the owner. Record explicit language choices in `i18n_opt_in`.
- Store `primary_locale` as `en` and `secondary_locales` entries with `code` and `translation_strategy: "full_route_alt"` in `_locales.json` for approved translations. Check translated content, language direction, reciprocal hreflang and fallback URLs. Never publish empty alternates.

### Compare the approved route sets

- Follow [page-set expansion](page-set-expansion.md). Record the verified `org_type` in `_org_type.json`. Pass normalized retained paths and the concrete standard plan to this comparison. Save the result to `_page_set_gap.json`.
- Review source-only paths for preservation. Account separately for the additive standard and specialist minimums. An overlap can require another useful addition to meet the minimum.

```js
export function pageGap(retained, standard) {
  const source = new Set(retained);
  const floor = new Set(standard);
  return {
    source_routes: [...source],
    canonical_floor_routes: [...floor],
    missing_routes: [...floor].filter(path => !source.has(path)),
    extra_routes: [...source].filter(path => !floor.has(path)),
    planned_routes: [...new Set([...source, ...floor])]
  };
}
```

- Save specialist briefs in `_jewels.json` as an array. Include `route`, audience, intent, heading, useful outcome, sections, source IDs, media permissions, related links, appropriate schema and evidence needed for each page.
- Combine retained paths, concrete standard routes and specialist routes across approved languages. Document locale-specific slugs in `hreflang_pairs`. Verify actual destinations, content and journeys independently of counts.

## Phase 0f — Enrich remaining gaps

- Check provider availability, entitlement, unit price, quota, licensing and consent before each additional search. Record failed and pending operations before retrying. Stop when identity, terms or budget remain unclear.
- Use direct source documents and licensed search for unresolved details. Google’s [Custom Search JSON API](https://developers.google.com/custom-search/v1/overview) is closed to new customers and gives existing customers until January 1, 2027 to transition. Avoid new dependencies on it.

## Phase 0g — Link claims to the bibliography

- Require an APA citation and source URL for quantitative claims, including dates, prices, comparisons and counts. Reconcile authors, year, units and exact passages before presentation.
- Key `_citations.json` by stable reference ID. Match each page’s linked markers to unique reference entries and verify that the cited source supports the claim.

### `_citations.json`

This example identifies the JSON specification.

```json
{
  "ref-1": {
    "authors": ["Bray, T."],
    "year": 2017,
    "title": "The JavaScript Object Notation (JSON) Data Interchange Format",
    "url": "https://www.rfc-editor.org/rfc/rfc8259.html",
    "apa_formatted": "Bray, T. (2017). The JavaScript Object Notation (JSON) data interchange format (RFC 8259). Internet Engineering Task Force. https://www.rfc-editor.org/rfc/rfc8259.html"
  }
}
```

## Build handoff

### `_research.json`

Synthetic local service example. Use only approved public values in the business profile. For a visitable location provide the verified public address instead of the service-area-only setting.

```json
{
  "mode": "local-business",
  "category": "local",
  "business": {
    "name": "Example Repairs",
    "service_area_only": true,
    "service_area": "Example County",
    "phone": "+1 202 555 0140"
  },
  "provenance": { "warnings": ["Booking link awaiting confirmation"] },
  "gaps": { "locales": "_locales.json", "page_set": "_page_set_gap.json", "jewels": "_jewels.json" }
}
```

- Store provenance separately from scalar contact values. Add verified identity, operations, offerings, trust, brand, marketing, media and SEO records as applicable. Link each to its evidence and reconcile duplicate fields.
- Keep required artifacts outside `dist/`. Run the applicable [quality gates](quality-gates.md) with Node from the installed site generation directory and the project root as argument.
- Check `validate-nap-consistency.mjs`, `validate-brand-colors.mjs`, `validate-typography.mjs`, `validate-citations.mjs` and `validate-banned-slop.mjs`. Inspect skips, warnings and measured coverage. Verify factual support, browser rendering, permissions and font loading separately.
- Run `validate-page-set-completeness.mjs --dir <project-root>`. Inspect `_route_inventory_gap.json` and verify every mandatory path and redirect against the running release.

## Adapt research to the site

- **SaaS** — Check published plans, integrations, documentation, changelogs and comparable pricing dates. Verify customer permissions and avoid inferring capabilities from logos.
- **Portfolio** — Check each project’s credits, dates, work samples and client permissions. Link substantive case studies and original publications.
- **Nonprofit** — Reconcile mission, programs, events and donations with approved records. For US organizations check matching identifiers and relevant filing years in [IRS records](https://www.irs.gov/charities-non-profits/tax-exempt-organization-search).
- **Government and institutions** — Inventory full service paths, current policy versions, accessible documents and official public contacts. Validate routes around real tasks with users.

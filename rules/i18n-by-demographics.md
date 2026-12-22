---
last_reviewed: 2026-12-21
superseded_by: null
name: "i18n-by-demographics"
priority: 3
pack: "website-build"
triggers:
  - "spanish"
  - "portuguese"
  - "i18n"
  - "translate"
  - "locale"
paths:
  - "org:website_build"
---

# i18n by Community Demographics

Use language spoken at home in the documented service area to decide when to add locale mirrors.

## Rule

- Auto-generate mirrors when all four local policy conditions hold.
  1. The organization has a defined local physical service area.
  2. At least 10% of the measured population speaks the additional language at home.
  3. The organization is a local business, nonprofit, church, government, healthcare, legal or education provider.
  4. Confirm staff support for that language and set `_research.json.has_bilingual_staff = true`.
- Flag a share of at least 5% with more than 25,000 metro speakers for manual review. This secondary signal alone cannot trigger publication.
- Record manual opt-ins in `_research.json.i18n_opt_in`, for example `["es","pt"]`. Review applicable language access obligations separately.

## Phase order

1. **`geo_extract`** — confirm the service area in `_research.json`. A mailing address alone cannot establish coverage.
2. **`demographics_lookup`** — use the latest suitable US ACS five-year B16001 or comparable local statistics. Cache 30 days by dataset, vintage and geography.
3. **`locale_select`** — record qualifying languages, staff confirmation, opt-ins and unresolved cases.
4. **`translate`** — draft and review all public routes for each selected language.
5. **`route_emit`** — emit localized URLs and reciprocal alternates for equivalent pages.
6. **`hreflang_audit`** — verify each alternate returns 200, is indexable and includes itself, its peers and the chosen x-default fallback.

## LOCALE_INFER_TABLE

- Record the source URL, release year, geography IDs, universe, counts, margins of error and calculation. Avoid overlapping areas and rounded thresholds.
- In the [2024 B16001 table](https://api.census.gov/data/2024/acs/acs5/groups/B16001.html), Spanish share is `B16001_003E / B16001_001E` for residents aged five and older. Verify labels for every vintage.
- Include speakers across English proficiency levels. Never add a category subtotal to its children or assign an entire grouped category to one language.
- Route suppressed, negative, missing, zero-denominator or threshold-uncertain estimates to review. Keep uncertainty visible.
- Ethnicity, ancestry and neighborhood names cannot establish language. Compare [survey definitions](https://www.census.gov/topics/population/language-use/about.html) before using international data.

## ROUTE_SHAPE

- Keep English unprefixed on English-default sites. Use `/{locale}/{path}` for translations and self-canonical URLs for distinct translations.
- Use [fully qualified alternate links](https://developers.google.com/search/docs/specialty/international/localized-versions) on every equivalent page.
- Link to the same page in the chosen language from the header using native names such as Español. Preserve explicit selection on future visits.
- Use `Accept-Language` as a hint. Keep every URL directly accessible without cookies or forced redirects.

## TRANSLATION_QUALITY

- Use the approved Workers AI model for drafts and an approved Claude review for the ten highest-impact routes. Follow current routing policy.
- Have a fluent reviewer check tone, calls to action, form errors, dates, amounts, names and terminology in context. Escalate regulated content to a qualified reviewer.
- Reject placeholders, unreviewed machine output, broken interpolation and missing strings. Test the full conversion journey.

## JSON-LD per locale

- Set [inLanguage](https://schema.org/inLanguage) on WebPage and other supported types. Preserve organization identity and use only verified localized names.
- Translate visible FAQ questions and answers individually. Match breadcrumb names and URLs to the localized route.

## SEO_CITY_PAGES

- Use local SEO templates only for served locations with distinct, verified local information. Avoid [doorway pages](https://developers.google.com/search/docs/essentials/spam-policies).
- Keep the internal cap of 200 city pages per locale. Review usefulness even below the cap.

## ACCESSIBILITY_TIE_IN

- Set `<html lang>` to the primary language and mark changes in language per WCAG [3.1.1](https://www.w3.org/WAI/WCAG22/Understanding/language-of-page.html) and [3.1.2](https://www.w3.org/WAI/WCAG22/Understanding/language-of-parts.html).
- Set [direction](https://www.w3.org/International/questions/qa-html-dir) separately for RTL scripts. Check mixed-direction text, focus order and localized labels.

## FAILURE_CASE

- Fail the build for a missing required mirror or broken alternate. Test exactly 10%, just below threshold, missing staff evidence and manual opt-in.
- For example, 1,000 Spanish speakers among 10,000 eligible residents meets the threshold. A Hispanic population count alone leaves the decision unresolved.
- The threshold is internal policy. Assess [Title II applicability](https://www.ada.gov/resources/web-rule-first-steps/) separately for state and local public entities.

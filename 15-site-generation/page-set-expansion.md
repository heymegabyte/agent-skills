---
name: "page-set-expansion"
description: "Plan retained, standard, specialist and translated routes by organization. Check built HTML, inventory coverage, source authority and actual user journeys."
updated: "2026-12-14"
---

# Page-Set Expansion

Preserve useful source routes and add the missing services a visitor needs.
Define the required pages from evidence before counting them. A successful count alone cannot establish content quality.

## Discovery Rule

- Resolve the organization with [Goal and Brief](../02-goal-and-brief/SKILL.md). Confirm actual services and record evidence IDs. A domain suffix alone cannot classify a business.
- Write the confirmed code as `org_type` in `_org_type.json`. Keep unresolved classifications visible in the brief. Never select a larger category to disguise uncertainty.
- Preserve the original URL list and classify each path in `_url_inventory.json` under [source-site enhancement](../rules/source-site-enhancement.md). Document every merge, redirect and removal.
- Deduplicate aliases and map each retained source path to its actual destination. Check the full redirect chain and final content on the deployed site.

## Org-Type Canonical Floor

These project minimums match [the inventory validator](validate-page-set-completeness.mjs). A jewel is a specialist page with an independently useful outcome.

| Code | Standard | Jewels | Added per language |
| --- | ---: | ---: | ---: |
| `nonprofit` | 14 | 10 | 24 |
| `saas` | 10 | 8 | 18 |
| `local` | 12 | 8 | 20 |
| `portfolio` | 5 | 6 | 11 |
| `church` | 10 | 6 | 16 |
| `gov` | 12 | 5 | 17 |
| `edu` | 12 | 6 | 18 |
| `healthcare` | 12 | 6 | 18 |
| `legal` | 10 | 6 | 16 |

- Per language, require distinct retained paths plus the standard and jewel minimums. A retained path occupies one slot. If it already serves a standard need, plan another useful addition.
- Store concrete required paths in `_page_set_gap.json.canonical_floor_routes` and specialist briefs in `_jewels.json` with a `route` per entry. Resolve every slug before verification.
- Count the union of retained and planned paths. The higher of that count and the additive minimum sets the floor. Every named path remains required.
- The validator fills unspecified slots numerically. Review page purpose and the standard versus jewel split separately. If evidence cannot support the floor, report the gap.

## Org-Type Standard Page Sets

Use the examples below to select actual services. Replace irrelevant suggestions with evidenced alternatives and record the rationale. Avoid repetitive pages created solely for ranking.

### Nonprofit

- Standard candidates include `/`, `/about`, `/team`, `/services`, `/blog`, `/donate`, `/volunteer`, `/we-need`, `/contact`, `/faq`, `/events`, `/privacy`, `/accessibility` and `/terms`.
- Add real program and post detail pages. Publish a service schedule only when applicable. Confirm registration and approved donation methods with the owner.
- Choose at least ten distinct specialist routes from the nonprofit source map or supported alternatives.

### SaaS / API / Platform / Dev-Tool

- Cover the homepage, pricing, features, integrations, docs, blog, organization, contact, privacy and terms. Add actual cookie disclosures and data processing terms where applicable.
- Specialist candidates include `/changelog`, `/security`, `/status`, `/customers`, `/roadmap`, `/api`, `/sdk` and a factual comparison. Avoid invented plans, customers or certifications.

### Local Business

- Cover identity, location, hours, team, services, detail pages, gallery, reviews, contact, real questions, accessibility and privacy. Add current specials and verified locations where useful.
- Assess insurance, financing, before-and-after examples, articles, menu, booking, emergency contacts and service areas. Publish only offerings supported by owner records.

### Portfolio / Personal / Founder

- Cover the homepage, biography, work, a substantive case study and contact. Include a blog when it has published material.
- Consider `/now`, `/uses`, `/colophon`, `/reading-list`, `/talks` and `/press`. Verify current roles, publication rights, dates and credits.

### Church / Religious Org

- Cover mission, history, leadership, service times, sermons, events, groups, giving, first visits and contact. Use the community's own terms.
- Consider lifecycle events, private prayer requests, missions, transcripts, a library and multilingual resources. Obtain permission for recordings and minimize sensitive submissions.

### Government / Institutional / Civic

- Cover service discovery, departments, leadership, meetings, agendas, documents, news, records requests, public contacts, transparency, privacy and accessibility.
- Consider feedback, jobs, emergency information, language services and open data. Link official sources and date time-sensitive notices.
- Check applicable [public entity requirements](https://www.ada.gov/resources/web-rule-first-steps/). Record tested coverage and known barriers. A language selector alone cannot establish conformance.

### Education

- Cover mission, institution, programs, faculty, admissions, calendar, news, student life, families or alumni, activities, giving and contact as relevant.
- Consider tuition and aid, visits, library, handbook, governance and transcript requests. Route personal records through the institution's approved process.

### Healthcare

- Cover identity, organization, providers, services, insurance, portal, appointments, locations, contact, privacy, accessibility and actual questions.
- Consider billing, forms, conditions, telehealth, after-hours instructions and education. Verify insurer, privacy and estimate guidance with the practice before publication.
- Separate appointment requests from confirmed bookings. Route sensitive information to the approved patient system.

### Legal

- Cover identity, firm history, attorneys, practice areas, results where permitted, contact, updates, questions, privacy and relevant disclaimers.
- Consider fees, portal, community, press, languages and after-hours contact. Confirm jurisdiction, permissions and approved wording with the practice. Never imply guaranteed outcomes.

## Cross-Multiply with i18n

- Follow [locale planning](../rules/i18n-by-demographics.md). Keep English unprefixed. Use `_locales.json` with `locales` or the research pipeline's `secondary_locales` entries.
- For full translations include every English route, even routes above the floor. Provide `hreflang_pairs` for translated slugs, for example `[{"en":"/contact","es":"/es/contacto"}]`.
- Eight retained pages plus 14 standard and ten specialist additions yield 32 routes. Three full languages require 96. If 129 other posts are translated too, the total is 483.
- Check reciprocal [language annotations](https://developers.google.com/search/docs/specialty/international/localized-versions), visible translations and navigation. A large locale cannot fill another locale's gaps.

## Content Authority per Page

- Verify facts, date ranges, denominators, primary sources and permissions. Preserve an evidence ID for each claim and an accessible path to the supporting source.
- Match [structured data](https://developers.google.com/search/docs/appearance/structured-data/sd-policies) to visible content. Mark up a fundraising event only for a genuine event.
- Use descriptive contact links and meaningful headings. Keep the source text and the scope of consent available for editorial review.

## Jewel Content Authoring Playbook

- Give each owned change the organization code, audience need, route, research, brand constraints and applicable [brief fields](research-pipeline.md). Record facts still awaiting confirmation.
- Return typed content blocks, justified JSON-LD, citations and evidence of the primary action. Keep uploads, quotes and named people within the approved scope.
- Verify the accessible rendered route and its next action. Resolve gaps with the owner before publication.

### Nonprofit Jewel → Source Map

- `/financials` — use approved statements and [public filings](https://www.irs.gov/charities-non-profits/tax-exempt-organization-search). Identify the reporting period and show calculations. Verify any badge rights.
- `/annual-report` — reconcile outcomes with the approved report. Credit authors, link an accessible copy and omit private donor details.
- `/planned-giving` — obtain current, jurisdiction-specific text from the organization and its advisers. Avoid hard-coded thresholds, sample bequests or improvised asset instructions.
- `/ways-to-give` — link each supported gift method to its verified flow. State the recipient, recurrence and contact path.
- `/donate/{campaign-slug}` — check the campaign, target, currency, amount raised, update date and match conditions. Use approved test data to verify checkout.
- `/parish-toolkit` — publish current, authorized resources in accessible formats. Name an owner and revision date.
- `/partners` — verify each relationship and permission to display the logo or name. A mention alone does not establish sponsorship.
- `/press` — identify the outlet, headline, date and original article. Use licensed assets and avoid claiming the organization authored third-party coverage.
- `/testimonials` — record consent, verify exact statements and disclose relevant relationships. Protect identities and avoid invented endorsements.
- `/transcript` — review transcription against the source. Include speakers, relevant non-speech information and [captions](https://www.w3.org/WAI/media/av/captions/) for video.
- `/alumni` — use approved biographies, dated roles and licensed portraits. Confirm permission for ongoing publication.

### SaaS Jewel → Source Map

- Link changelog entries to actual releases. Support status claims with incident records and define the reporting window.
- Confirm assurance claims, named customers and roadmap commitments with the relevant owners. Date comparisons and link primary evidence.
- Build API and SDK examples from the supported contract. Test examples against controlled fixtures and state version limits.

### Local-Business Jewel → Source Map

- Confirm accepted coverage, financing terms, availability and opening hours from current owner records. Keep the booking state explicit.
- Verify any before-and-after media rights and dates. Have the operator review menu text and allergen details. Preserve an accessible alternative to image menus.
- Serve real locations with distinct evidence and directions. Avoid duplicated area pages and unverified emergency availability.

## Verification

- For static HTML, run `node 15-site-generation/validate-page-count.mjs <build-dir>` from this catalog. Supply a project containing `dist/` or the `dist/` directory itself.
- The offline counter checks actual HTML. When supplied, `dist/sitemap.xml` must contain a URL set or a [single index](../05-architecture-and-stack/dynamic-sitemap-from-d1.md) of root-level XML files on the same origin. Every listed page requires built HTML. Supply [lastmod](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) only for verified significant changes.
- A classified build needs `_url_inventory.json`. For a greenfield project use an empty array. The counter also runs the organization gate and that gate writes `_route_inventory_gap.json`.
- Legacy static builds without a plan get a narrower home, about, offerings and contact check. Without classifications every documented source route must be present.
- For SSR or mixed delivery use [the inventory CLI](validate-page-set-completeness.mjs) and [release checks](quality-gates.md). Verify responses and content independently of sitemap declarations.
- Run `validate-citations.mjs`, `validate-banned-slop.mjs` and `validate-internal-links.mjs` on their documented inputs. Separately inspect named links, evidence and external destinations.

## See Also

- [Source fidelity](source-fidelity-loop.md) and [domain features](domain-features.md)
- [Local SEO](local-seo.md), [page metadata](../09-brand-and-content-system/per-route-metadata.md) and [citation policy](../rules/citations.md)

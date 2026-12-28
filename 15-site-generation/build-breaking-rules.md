---
name: "15 build-breaking site-rebuild rules"
description: "Site rebuild acceptance checks for content preservation, migrations, design, media, interactive features and typed generation."
metadata:
  version: "1.2.0"
  updated: "2026-12-14"
  effort: "high"
  context: "fork"
license: "Rutgers"
compatibility:
  claude-code: ">=2.0.0"
  agentskills: ">=1.0.0"
---

# 15 — Build-Breaking Site Generation + Rebuild Rules

> For internal review, follow the [visual inspection loop](../07-quality-and-verification/visual-inspection-loop.md). Use approved generation tools for new images. Check current pricing before allocating any generation spend.

Adapted from the May 2026 rebuild rules. Apply each check to its trigger and approved scope. Treat design thresholds as project targets. Existing authorization, truthful content and accessible alternatives take precedence over numeric targets.

- Acceptance checks describe outcomes. Verify the consuming project implements any example paths, routes and components before using them.
- Record the tested revision, route, expected result, observation and evidence. Mark unavailable checks unverified and document exclusions.
- Preserve the full authorized source inventory. Respect [crawler directives](https://www.rfc-editor.org/rfc/rfc9309.html), rate limits and rights to republish. Record unavailable items for follow-up.
- For motion and media, check [WCAG 2.2](https://www.w3.org/TR/WCAG22/) with keyboard input and reduced motion. Include pause controls, captions, transcripts and static alternatives as applicable.
- Keep captured media, research records and review reports outside the public bundle. Inspect the emitted file list for private assets and verify that restricted URLs are inaccessible without authorization.

## Every site rebuild (source site exists)

### Logo extraction chain

Walk ALL logo sources in order:

1. Header `<img>`
2. `<link rel=icon>`
3. `<link rel=apple-touch-icon>`
4. `og:image`
5. `wp-content/squarespace/wix` theme paths
6. `favicon.ico`
7. Wayback

- Verify visually that each candidate belongs to the organization. Preserve the approved logo and favicon. A generic icon or social card alone cannot establish identity.

### Theme + brand-splash extraction

- Match source theme (light vs dark) when extractable.
- Extract logo's icon-only region as `brand-splash.png` (hero bg) + `brand-mark.png` (favicon source).
- Match logo font as `--font-heading` site-wide.

### Media walk

Walk EVERY page for ALL:

- `<img>` + `<picture>` + CSS bg
- Slider/swiper/splide/glide + Squarespace/Wix gallery
- Lazy `data-src` + `og:image`
- Downloadable PDFs/DOCs (resumes, brochures, menus)

- Preserve slider groups with order.

### Augmentation

- Inventory source images by stable identifier. Add authorized images where they improve the page and meet its performance budget.
- Augment via GPT Image 2 (primary), Pexels, Pixabay, Google CSE.
- Feature linked PDFs prominently (e.g. team CVs on `/about`).

### Post-build vision pass

- Compare matched screenshots with the approved source. Record each gap and its owner. Verify the fix on the same viewport before proposing reusable changes upstream.

## Every site rebuild (full-corpus mandate)

***DEFAULT IS KEEP EVERY ORIGINAL PAGE***

### Crawler scope

Crawler MUST enumerate the source's complete URL set:

- Fetch `robots.txt` first, follow permitted sitemap indexes and walk authorized HTML links breadth first.
- CMS-specific index pages: `/blog`, `/news`, `/press`, `/portfolio`, `/projects`, `/team`, `/services`, `/case-studies`, `/publications`, `/events`, `/awards`, `/recipes`, `/locations`, `/products`
- Discover public feeds, pagination and CMS sitemaps. Use private CMS exports only when explicitly authorized.
- Wayback fallback

- Account for every authorized URL, including pages beyond top-level navigation. Record exclusions, inaccessible sources and unresolved URLs separately.

### Default policy

- For each original URL, record a retained page, approved move, merge or intentional removal. Check retained pages for real content, metadata and applicable structured data.
- Merge only after confirming equivalent intent and preserving unique content, downloads and inbound links.
- For static assets served on the original host, map merged paths in `_redirects` using rules such as `/old-about /about 301`.

### Build gate

- Request each original URL on the deployed source host. Verify the first status and Location before following it. Fail on loops, unrelated targets, soft 404s and unintended removal.

### Per-page requirements

Every page must run through:

- AI editorial pass (clean grammar+typography+rhythm WITHOUT rewriting facts/quotes/dates/names).
- Universal hyperlink mandate.
- ≥2 contextual internal links to sibling routes + ≥1 outbound link to canonical sources/journals/orgs/PDFs.

## Every site rebuild (media+video — both extracted)

***IMAGES AND VIDEO BOTH EXTRACTED***

### Video walk

Walker MUST capture:

- `<video>` + `<source>` + `<iframe src*=youtube|vimeo|wistia|loom>`
- `data-video-id` + CSS `background-video`
- Autoplay-loop hero MP4s + animated WebPs + lottie `.json` animations

### `_videos.json` output

- Record source, poster, duration, dimensions, captions, transcript, usage rights and placement. Keep accessible alternatives available if embedding or playback fails.

### Augmentation

- Pexels Video API + YouTube Data API search by topic.
- GPT Image 2 image generation is PURPOSE-CRAFTED PER SLOT.

### Per-slot GPT Image 2 prompt mandatory fields

1. Route+section it lives in
2. Page topic+intent
3. Brand palette tokens (e.g. "matte navy #060610 + cyan accent #00E5FF")
4. Composition+aspect ratio (16:9 hero / 1:1 card / 4:5 portrait)
5. Subject specificity ("octogenarian volunteer plating soup, soft window light, documentary style" NOT "people helping")
6. Negative prompt (no text, no watermarks, no AI artifacts, no extra fingers, no logos)

- Generic "create a hero image" prompts = fail; per-slot specificity required. Same prompt template applies to GPT Image 2, Ideogram, Stability — reuse the slot-prompt across providers with a fallback chain.

## Every site (deep crawl)

- When source has list pages (`publications|team|portfolio|projects|services|case-studies|blog index`), crawler MUST follow each detail link, extract short summary + outbound link per item, skip quoted academic abstracts (duplicate-content risk).

## Every site (dual-vision checkpoints)

Follow the [visual inspection loop](../07-quality-and-verification/visual-inspection-loop.md). Use subscription clients through the approved wrapper. Keep generation charges separate.

1. **Section** — inspect the rendered layout at 1280px. Verify wrapping, overlap and media loading.
2. **Route** — exercise controls, inspect accessibility and review all six viewport sizes.
3. **Iteration** — compare matched screenshots from consecutive builds. Investigate changes to layout, typography and brand.
4. **Release** — review every route at all six sizes. Have Codex independently assess the homepage, hero and brand fidelity against approved references.

Record release, route, viewport, state, screenshot digest, reviewer, findings and score in `_iteration_log.json.vision_checkpoints[]`.
Require at least 9/10 from each required reviewer. Recheck fixes. Missing reviews and unresolved defects still block release after three rounds.

## Every site (gorgeous loop pre-deploy)

- Final critique-and-edit LLM pass — "Make this website even more beautiful + gorgeous + creative + intuitive + clever + witty + interesting + cool" — max 3 rounds, each round applies concrete edits. Runs AFTER content/build, BEFORE deploy.

## Every site (grammar audit)

- Post-generation LLM pass fixes typos, subject-verb agreement, tense, Oxford-comma WITHOUT rewriting/removing information. No content reduction, no paraphrase.

## Every linked PDF

***PRIMARY RESEARCH — NOT JUST AN ASSET***

When source site links a PDF (CV, resume, brochure, menu, whitepaper, annual report):

1. Extract text locally. For scanned pages apply [OCR](https://www.w3.org/WAI/WCAG22/Techniques/pdf/PDF7) and compare names, dates and numbers with the rendered document.
2. Store approved facts by URL, page and revision in `_pdf_facts.json`. Keep unverified or private fields out of generation inputs.

### CV as picture-of-the-soul

- Verify publication consent for each CV entry and cite its source page. Preserve omissions requested by the subject.
- CVs render as interactive Timeline component on `/about` (or new `/cv` route): vertical chronology, year markers, expandable role/event cards with concise summary + hyperlinks, in-viewport fadeIn, supplementary metadata with ≥7:1 contrast.

### Web-research enrichment per timeline node

- Match related papers, institution pages and news mentions against the person, role and date. Cite confirmed matches only.

## Every site (impact/stat rollup section mandatory)

***UNIVERSAL — non-profit + SaaS + service business***

### When this fires

- Every site whose `_research.json` resolves ≥3 quantifiable stats (donors|volunteers|meals served|customers|years operating|lives impacted|revenue|$ raised|publications|projects shipped|members|clients|countries served) MUST render an "Our Impact in Numbers" section.

### Layout

- Section title variants: "Our Impact in Numbers" | "By the Numbers" | "Trusted by Thousands" | "Our Track Record" | "Since YYYY".
- Above-fold-or-second-screen on homepage.
- 3-4 column responsive grid (1col@375 | 2col@768 | 4col@1280).
- Each stat = oversized animated counter (`clamp(2.5rem,8vw,5rem)`) + label below + optional icon above.
- Counter rolls in via IntersectionObserver+rAF per "Every stat block" rule.
- Render the verified value, units, reporting period and source before enhancement. Animate only a decorative copy with motion enabled.

- NEVER ship a non-profit/SaaS/service site without stat-rollup when stats exist.

### Acceptance check for stat counter section

- For three or more verified statistics, compare each rendered counter and accessible name with the source. Test with scripts disabled, reduced motion and the final animation frame.

## Every site rebuild (cross-site _redirects + canonical chain)

***BETWEEN OLD+NEW LIVE INSTANCES — UNIVERSAL — BUILD-BREAKING when both resolve***

### Trigger

- Apply permanent redirects at an approved production cutover. Keep preview hosts out of the permanent map.

### Requirements

- Configure the host that receives the old request. For [Cloudflare static assets](https://developers.cloudflare.com/workers/static-assets/redirects/), use source, destination and status in that order.
- For example, put `/old-team https://new.example.org/team 301` on the old host. Handle routes served by Worker code in the Worker or an upstream redirect rule.
- Map each changed path directly to its final URL. Leave unchanged URLs alone. Test query handling and trailing slashes.
- Use absolute self-referencing canonicals on destination pages. A canonical link alone cannot redirect a visitor. Report lack of control over the old host.
- Update internal links and submit the new sitemap. Monitor both properties using the [site move checklist](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes).

### Acceptance check for cross site redirects

- Compare the entire original inventory against the map, including paths missing from the new sitemap. Verify one hop to the expected 200 page and its canonical. Check approved 404 or 410 removals separately.

## Every site rebuild (complete blog/content corpus import)

***NEVER SUBSAMPLE — reinforces full-corpus mandate***

### Trigger

- When source site has blog/news/journal/article/post index.

### Requirements

- Reconcile all original post IDs with approved imports, redirects and removals. Preserve dates, authorship, citations and media rights.
- Provide [crawlable pagination](https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading) using real page URLs and links even when adding infinite scroll. Test the final partial page.
- Show verified post metadata and corresponding BlogPosting markup. Preserve approved comment threads. Offer related posts where relevant.
- Categories+tags become FUNCTIONAL filter chips that actually filter the listing — not styled stubs.
- Per-post images extracted from source + augmented per "Every page (media density)" rule.

### Acceptance check for blog corpus complete

- Compare exact post IDs across all rendered pages with the expected set. Reject duplicates and missing posts even when counts match. Test every available filter and the clear action.

## Every donation/give CTA (Stripe-first GiveDirectly UX)

### When this fires

- Check every donation form and giving route on nonprofit, church, school, community organization, charity, foundation and religious organization sites. Include `/give`, `/donate` and homepage forms.

### Requirements

- Apply [payment policy](../rules/payments.md) and the [Stripe donation contract](../06-build-and-slice-loop/stripe-first-donations.md). Use Stripe-hosted Checkout with Link enabled where eligible. Keep approved alternative giving methods below the primary form.

### Layout pattern

1. Show Monthly initially when supported and keep One-time visible. Require explicit confirmation of recurring terms before billing. For unavailable recurring service document the capability exception and show the actual availability.
2. Validate configured currency, bounds and amount presets. Offer a custom input with the correct decimal precision. Reject unsupported amounts and totals, including optional extras.
3. Present a single primary action with recipient, exact total, currency and cadence. Optional extra contributions start unchecked. Refresh the quote and consent after edits.
4. Cite organization-specific impact, financial and tax claims. Omit unsupported claims. Keep donor names private unless the donor authorizes publication.

### Stripe setup

- Verify `POST /api/donate/checkout` or its documented compatibility route. Validate merchant and campaign ownership. Use `payment` for one-time gifts and `subscription` with a monthly line item for recurring gifts.
- Reconcile verified paid events once per payment. Use the paid Session for one-time gifts and the paid invoice for subscriptions, including the first invoice. Deduplicate ledger entries and Amazon SES acknowledgements across concurrent deliveries and retries. Record refunds separately.

### Acceptance check for donation stripe first

- Capture equivalent browser and sandbox evidence when the consuming project lacks automation.
- Check `<form data-donation>`, accessible choices, supported presets, custom input and the real hosted redirect. Reject a primary external widget, hidden cadence, unchecked server amounts, unavailable account acceptance or a browser-only success claim.
- Exercise cancellation and retry in a [Stripe sandbox](https://docs.stripe.com/testing). Confirm draft recovery and duplicate prevention. Redact personal data from reports.

## Every publication card (enriched)

***ABSTRACT + JOURNAL + PDF + YEAR + AUTHORS — UNIVERSAL — BUILD-BREAKING — extends "Every publication tile"***

### When this fires

- When a site has a `/publications`, `/research`, `/papers`, or `/portfolio` page.

### Fields to verify per card

1. **Abstract/summary** — 2-4 sentence paraphrase (NOT copy-paste of quoted abstract — duplicate content risk) derived from Crossref/Semantic Scholar/PubMed
2. **Authors** — preserve credited names and order. Link only confirmed identity matches. If the card truncates the list, make the full attribution available.
3. **Journal/venue name** — styled badge, hyperlinked to journal homepage
4. **Year** — displayed prominently, used for chronological grouping
5. **DOI or direct URL** — primary CTA button "View Article →" (`target=_blank, rel=noopener`)
6. **PDF link** when a verified, authorized open-access copy exists. Test the actual document before displaying a download action.

### Listing layout

- Group cards by year (descending) with year dividers: `<h2 class="year-divider" data-year="2024">2024</h2>`.
- Never a flat unsorted list.
- Offer topic filters only where verified subject metadata exists.

### Acceptance check for publications enriched

- Compare the visible summary, authors, venue and year to the primary record. Flag unresolved fields for review. Verify every displayed action and its accessible label.

## Every publication tile (deeplink or redirect)

***NEVER INTERNAL DUPLICATE-CONTENT STUB***

### Requirements

- Prefer a verified DOI or publisher landing page. Preserve useful original detail pages under the enrichment policy below.

### Discovery chain (skill 15 publication-deeplink-resolver)

1. Scrape source-site publication PDF/citation block for DOI/journal name/year
2. Check [Crossref metadata](https://www.crossref.org/documentation/retrieve-metadata/rest-api/rest-api-filters/) and compare title, authors, version and venue before accepting a candidate DOI.
3. PubMed E-utilities `esearch.fcgi?db=pubmed&term=<title>+<author>` for biomedical
4. arXiv API for STEM preprints
5. Check the author's institutional publication list for ambiguous matches.
6. Journal homepage search if title matches exactly

- Record the confirmed destination and source in `_publications.json`. Mark unresolved matches explicitly.

### Tile requirements

- Give each verified destination a descriptive link. Keep secondary links outside the primary anchor.
- Keep an enriched internal detail route when it adds original material. Avoid duplicating the external abstract.
- If no verified deep link exists, link to the expanded index entry. For a retired detail URL use `/publications/old-paper /publications#old-paper 301`.

### Acceptance check for publication deeplinks

- Check each card against its verified external work, enriched detail page or existing index anchor. Open the target and confirm the work and authors match.
- Check every former detail URL against the original inventory, including the rendered fragment target in a browser.

## Every site with blog source corpus (preserve publication routes)

***Preserve the corpus and approved site type.***

### Trigger

- Five or more distinct dated posts trigger a blog review. Confirm whether the publication is the main product or one section of a wider site.

### Requirements

1. Import ALL posts (per "Complete Blog/Content Corpus" rule)
2. Preserve the original and attribution. Review edits separately and publish only authorized changes. Compare facts, dates, quotes, links and media with the original.
3. Preserve authorized source media and attribution. Check replacements against the editorial brief.
4. For blog-first sites, place the index on the homepage. Otherwise retain the main journey and link the dedicated archive.
5. Apply [editorial policy](../skills/blog-publishing/SKILL.md) to new writing. Preserve authorized originals. Add FAQPage only for genuine visible questions and answers.

### Acceptance check for blog site type

- Verify the configured site type matches approval. Test the index and pagination directly and through navigation. Five posts on a service site must preserve its service homepage.

## Every site rebuild (source-site contact info preservation)

***UNIVERSAL — BUILD-BREAKING***

### Trigger

- When source contains direct staff/department emails, direct phone extensions, named-person contact cards, or department contact lists.

### Requirements

- Preserve every approved current public contact and department. Reconcile archived, personal or removed details with the owner before publication.
- Index approved fields in `_contacts.json` using stable person and department IDs. Keep same-name records distinct and preserve shared channels.

### Render

- `/contact` page has "Direct Contacts" section: per-staff card with photo + name + role + dept + email MailLink + phone TelLink + dept badge.
- Footer: general info + `/contact` deep-link.
- Department list cards: dept name + dept-level email + dept phone.

### Acceptance check for contact preservation

- Compare every approved contact ID and channel against the rendered directory. Test each mail and telephone link. Flag missing contacts and any unintended personal data.

## Every site with ≥2 team members in research (team page mandatory)

***UNIVERSAL — BUILD-BREAKING***

### Trigger

- When `_research.json.team[].length >= 2` OR source has `/team`, `/staff`, `/people`, `/faculty`, `/leadership`, `/board`, `/clergy`, `/about#team`.

### Requirements

- Dedicated `/team` route MUST be generated (OR integrated as section-with-anchor on `/about` for teams ≤4 people).

### Fields to verify for each person

- **Headshot** where permission and identity are verified. Use initials or a text label when missing.
- **Full name**
- **Job title / role**
- **Department** if applicable
- **Bio** 50-120 words (extracted from source, editorially improved — never rewritten, never fabricated)
- **Credentials/certifications** as styled badge pills (PhD, MD, JD, PE, CPA, MBA, etc.)
- **Social links** to authorized public profiles such as LinkedIn, ORCID or X. Follow the [social artwork and text fallback checks](../12-media-orchestration/social-brand-hex.md).
- **Email** only when approved for current public display
- **JSON-LD `Person` schema** (see "Every team member" rule)

### Ordering + layout

- Leadership/founders first, then alphabetical or by role seniority.
- Grid: 3-column at 1280px, 2-col at 768px, 1-col at 375px.

### Acceptance check for team page

- Verify every approved member is present on the team route or linked about section. Confirm labels, links, roles and the absence of unapproved contact data.

## Every site (branded 404 + 500 error pages)

***UNIVERSAL — BUILD-BREAKING***

### `404.html` requirements

- On-brand design with logo at top.
- `<h1>Page not found</h1>` (or equivalent in site's voice).
- Brief empathetic message ≤2 sentences.
- Where real search exists, use a labelled, named query field and a working search action. Otherwise offer links to available destinations.
- Top 5 most important site links as cards/chips.
- Primary CTA back to homepage.
- Full branding (nav, footer, theme, fonts) — NOT a plain white page.

### `500.html` requirements

- Same branding + `<h1>Something went wrong</h1>`, brief message, retry CTA, contact email `<a href="mailto:…">`.

### Worker integration (`src/index.ts` site-serving)

- A missing [R2 object](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/) returns `null` from `bucket.get(key)`. Serve the branded missing-page body with status 404.
- Unexpected failures return 500. Reserve 503 for temporary unavailability. If the fallback object is missing or unreadable, return minimal accessible text with the same status without another storage lookup.

### Acceptance check for error pages

- Request a nonexistent path and verify the 404 response, heading, homepage link and any search interaction.
- In an isolated fixture simulate an exception, temporary outage and absent fallback object. Check status and recovery links or plain text. Exclude private diagnostics.

## Every professional-services or consulting site (process / how-it-works section)

***UNIVERSAL — BUILD-BREAKING***

### Trigger

- When `_research.json.category` matches `legal | medical | dental | consulting | financial | marketing | engineering | architecture | accounting | coaching | therapy | design-agency | research | education | real-estate`.

### Requirements

- Homepage MUST contain a "How It Works" or "Our Process" section with 3-5 numbered steps.
- Each step: step number as large accent numeral or icon, step title (4-8 words), step description (20-40 words), optional icon illustration.
- Only include steps that the service actually performs. Keep the ordered sequence stable at mobile and desktop widths.
- Every step title linked to deeper service detail page when one exists.
- Section title variants: "Our Process" | "How We Work" | "Your Journey" | "The Path Forward" | "What to Expect".
- Placement: between hero and testimonials/social proof.

### Acceptance check for process section

- Assert homepage HTML contains `[data-section="process"]` OR `[data-section="how-it-works"]` with ≥3 `[data-step]` children, each having `[data-step-number]` + `[data-step-title]`.

## Every company founded ≥20 years ago (heritage timeline section)

***UNIVERSAL — BUILD-BREAKING***

### Trigger

- Use a verified founding date and completed anniversaries. When only the year is known, show “Since YYYY” and avoid a precise anniversary until supported.

### Requirements

1. **"Since YYYY" badge** on hero section styled with subtle aged/gold/serif treatment
2. Show documented milestones in chronological order on `/about`. Include dates, supporting links and approved imagery where available. Never invent events to reach a fixed count.
3. Show completed years only when the date supports a precise age.
4. **"Family-owned since YYYY"** or **"3rd generation"** notes in hero subheadline when applicable

### Acceptance check for heritage timeline

- Verify the founding claim, age calculation before and after the anniversary, and every rendered milestone against its source.

## Every site with ≥2 testimonials in research

***TESTIMONIALS SECTION — UNIVERSAL — BUILD-BREAKING***

### Trigger

- When `_research.json.testimonials[].length >= 2` OR source has any review/testimonial/quote section.

### Each testimonial card MUST include

- Preserve the exact authorized text in a `<blockquote>` inside a `<figure>`.
- Place attribution in a sibling `<figcaption>` per [HTML quotation guidance](https://html.spec.whatwg.org/multipage/grouping-content.html). Reserve `<cite>` for a work title. Preserve anonymity.
- **Star rating** as accessible SVG stars (1-5) when source has rating data.
- **Avatar** from an approved source image or an initials badge. Omit it when anonymous. Never synthesize a reviewer likeness.

### Layout

- For five or more quotes, use a labelled [carousel](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/) with keyboard controls. Start paused. Stop rotation on focus or hover and require explicit restart.
- Grid for 2-4 testimonials.

### Social proof augmentation

- Display current rating and count together only with applicable [Places attribution](https://developers.google.com/maps/documentation/places/web-service/policies). Omit the widget if the data or attribution is unavailable.

### Acceptance check for testimonials

- With two or more authorized quotes, compare each rendered quote, adjacent attribution and optional rating with its source. Exercise previous, next, pause and focus behavior.

## Every team member (Person JSON-LD)

***UNIVERSAL — BUILD-BREAKING***

### Example with verified fields

```json
{"@context":"https://schema.org","@type":"Person","@id":"https://example.org/team/alex#person","name":"Alex Example","jobTitle":"Editor","worksFor":{"@type":"Organization","name":"Example Press"}}
```

### Extended fields when available

- `"knowsAbout":["<topic>","<topic>"]`
- `"alumniOf":{"@type":"CollegeOrUniversity","name":"<school>"}`
- `"award":["<award name>"]`
- `"hasOccupation":{"@type":"Occupation","name":"<role>"}`

### Placement

- Reuse a stable person identifier across cards, bylines and detail pages. Match visible facts and omit missing fields. Follow [profile image guidance](https://developers.google.com/search/docs/appearance/structured-data/profile-page) for real portraits.
- On a dedicated profile page, reference the same person as its main entity.
- Author bylines on blog posts MUST link the `Person` JSON-LD to the post's `BlogPosting.author` field.

### Acceptance check for person jsonld

- Parse the rendered graph and resolve each card by identifier. Require the verified name and compare any job title, employer, portrait and public links with visible source-backed fields.

## Testimonials and reviews

- Verify permission and attribution for each quote. Preserve the original wording and date when known. Omit missing dates, ratings and identities.
- Keep third-party ratings out of the site's own structured data. Never infer a score or a review count from testimonial cards.
- Check [Google review guidance](https://developers.google.com/search/docs/appearance/structured-data/review-snippet) before adding Review or AggregateRating. Self-serving business reviews cannot qualify for review stars.
- Compare eligible first-party reviews with their visible source, reviewed entity, scale, count and calculation. Remove unsupported markup.

## Frequently asked questions

- Use questions from the source or verified customer inquiries. Publish complete answers and omit unsupported items. No minimum question count applies.
- Use native details and summary elements or accessible disclosure controls. Test keyboard access and visible focus.
- For genuine [FAQPage](https://schema.org/FAQPage) content, match each marked-up Question and acceptedAnswer to a visible item. Do not infer an FAQ from generic disclosure widgets.
- Run validate-jsonld-schema.mjs for basic structure and inspect the rendered answers separately. Remove unmatched entries. Check [current search eligibility](https://developers.google.com/search/docs/appearance/structured-data/faqpage) before discussing enhanced presentation.

## Every site with extractable source logo (brand colors from logo)

***UNIVERSAL — BUILD-BREAKING***

### Trigger

- Verify that a candidate image decodes, matches the organization and is approved. A successful HEAD request alone cannot establish brand identity.

### Requirements

- Measure the logo palette from the source artwork. Verify the chosen colors against the rendered brand assets.

### Required `_brand.json` shape

```json
{
  "primary": "#060610",
  "secondary": "#00E5FF",
  "accent": "#7C3AED",
  "color_source": "header_dom_scrape",
  "color_source_url": "https://example.org/",
  "confidence": 0.9
}
```

### Extraction priority chain (FIRST match wins, walk each before falling through)

1. **Logo analysis** — render SVG or decode PNG, exclude transparent pixels, cluster visible colors and verify the primary and secondary choices with the brand guide.
2. **DOM scrape** of source `header`/`nav` `background-color` + `<button class*="cta"|"btn-primary">` `background-color` via Playwright `getComputedStyle`
3. **`wp-content/themes/*/theme.json` palette field** for WordPress sites
4. **Social card** — measure dominant colors from the actual image when no stronger source is available.
5. **Industry default** ABSOLUTE LAST RESORT — MUST log warning + flag `color_source: "industry_default"`

### Acceptance check for brand colors

- If the original logo URL is set, reject `industry_default` as a color source.
- Verify that `theme-color` in `dist/index.html` matches `_brand.json.primary` ignoring letter case.
- Supply `_source_logo.png` in sRGB when the logo URL is set or the source is `logo_vision_extraction`. Require CIEDE2000 ΔE ≤ 30 to one of the top three alpha-weighted clusters. If `source_primary` is supplied, require ΔE ≤ 5 to that value.
- For each `<link rel="mask-icon">` present, verify its `color` against the primary token. Exercise `validate-brand-colors.mjs` on the rendered build.
- `_brand.json.confidence >= 0.7` when `color_source === "logo_vision_extraction"`.

**Reference incidents**:

- lonemountainglobal.projectsites.dev (2026-05-06): `theme-color: #1d3557` (navy) AND `mask-icon color: #2d6a4f` (green) — two hardcoded category-default colors not present in logo.
- njsk.org (2026-05-01): burgundy guess instead of extracted color — drove `feedback_brand_color_extraction.md`.

## Every page with ≥3 H2 headings (table of contents)

***BUILD-BREAKING — long-form content pages***

### Trigger

- Every page whose `<article>` or `<main>` contains ≥3 distinct `<h2>` headings.

### Requirements

**(a) Desktop (≥1024px)** — `<nav class="toc" aria-label="Table of contents">` as sticky sidebar:

```css
position: sticky; top: var(--nav-height, 5rem); max-height: calc(100vh - 6rem); overflow-y: auto
```

Left rail (25% width) alongside main content (75%).

**(b) Mobile** — collapsed accordion at TOP of `<main>` (above first H2):

```html
<details class="toc-mobile"><summary>On this page</summary><ol>…</ol></details>
```

**(c) TOC entries** — Render one real fragment link per heading during the build. Preserve existing IDs and generate unique stable IDs even for repeated titles.

**(d) Active state** — Indicate the current location with `aria-current="location"` and a visible cue beyond color.

**(e)** Verify each fragment resolves exactly once and stays visible below the sticky header on keyboard navigation.

### Acceptance check for toc

- Assert `<nav class="toc">` or `<details class="toc-mobile">` present, each H2 has corresponding `<a href="#…">` in TOC, each H2 has non-empty `id` attr.

## Every site rebuild (logo-text-color → navbar polarity)

***UNIVERSAL — BUILD-BREAKING — extends "BRAND COLORS FROM LOGO"***

### Trigger

- When source-site logo contains rendered text (wordmark logos, virtually all professional brand logos).

### Requirements

- Navbar/header background polarity MUST be driven by the logo's text-pixel luminance — NOT by site-theme aesthetic preference.

### Measure the wordmark separately

- `_brand.json.logo.text_pixel_color = "#hex"`, `_brand.json.logo.text_luminance = 0-1`.
- Isolate the wordmark using source layers or a verified mask. Measure relative luminance from rendered sRGB pixels after compositing.

### Navbar rule

- **White-or-light logo text (luminance ≥ 0.7)** → navbar background MUST be dark (≤ 0.25 luminance, primary brand color OR `#0a0a1a`).
- **Dark logo text (luminance ≤ 0.3)** → navbar background MUST be light (≥ 0.85 luminance, white/off-white).
- Same rule applies to hero band, footer, any section where logo renders.

### Contrast gate

- Apply a project floor of 4.5:1 to the wordmark. Compute (lighter luminance + 0.05) / (darker luminance + 0.05). [WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) exempts logotypes.

### Logo variants

- Select a verified light or dark variant using the active theme. Recheck contrast when the theme or header state changes.

### Acceptance check for navbar polarity

- Measure the rendered wordmark against its local background at every viewport, including sticky and overlay states. Fail below the project floor.

## Every site rebuild (progressive iteration enhancement + dual-source scrape)

***UNIVERSAL — BUILD-BREAKING — minimal-spend goody queue per build***

### Concept

- Every site rebuild is a versioned, additive iteration — NOT a from-scratch regeneration.
- `sites.iteration_count INTEGER DEFAULT 0` increments on every successful build.

### Dual-scrape requirement

- Build pipeline MUST scrape BOTH: original source site AND previous projectsites.dev deploy (when `iteration_count >= 1`).
- Persist `_dual_scrape.json = {original: {...}, previous_build: {...}, diff_strategy: "merge" | "override"}` BEFORE Phase 1.

### Goody queue (ordered, applied per iteration N as minimal-spend additive enhancement)

1. Person JSON-LD + ORCID enrichment per researcher
2. Publication sub-page enrichment to 300-500w (per "Every publication sub-page" rule)
3. Web Audio API podcast player UI shell on `/about` (loads progressive enhancement audio when iteration ≥ 3)
4. Offer a clearly labelled VoiceKit founder podcast with approved script, licensed narration and transcript.
5. Infographic gallery — 3-6 Recraft/Vega-Lite/GPT-Image-2 generated infographics on `/research`
6. Offer a captioned explainer using approved footage and verified key points.
7. Press kit page (`/press`) with logo downloads + bio variants + headshots + quotable stats
8. Interactive timeline component (Person/Organization timeline with year markers)
9. Speaking engagements aggregator (scraped from Google Scholar + conference sites via Exa)
10. Citation graph viz (D3-based, publication citation network)
11. AI-generated short-form video clips (`/highlights` route, 30s vertical clips from longer content)
12. Interactive case study deep-dives with scroll-driven storytelling (scrollama.js)
13. Personalized email-subscribe (Listmonk integration with topic preferences)
14. Full-text on-site search (Orama @ R2)
15. Reading-time + estimated-progress indicators per long-form page
16. Annotated map of research field sites / project locations
17. Embeddable widget per publication (researchers can iframe into their own pages)
18. RSS + Atom feeds for blog + publications
19. WebMention/Bridgy integration for academic Twitter+Mastodon cross-posting
20. ActivityPub publishing for federated discovery

- Order is roughly cheapest+highest-conversion-impact first.

### Container behavior

- Select the next eligible unused entry from the queue and record its ID, cost and outcome. A retry uses the same build ID. Persist successful applications once.

### Acceptance check for progressive iteration

- Increment the iteration count once per completed release. Verify skips, retries and exhausted queues separately.
- Compare newly applied IDs with their approved evidence. Preserve prior features unless explicitly retired.

### Premium tier acceleration

- Where the premium option is authorized, consider up to three eligible improvements. Confirm current cost and available budget first.

## Every publication sub-page (enrich 300-500w supporting parent kw OR 301)

***UNIVERSAL — BUILD-BREAKING — extends "Every publication tile"***

### Trigger

- When source has historical `/publications/<slug>` sub-pages AND publication-tile rule resolved a canonical external deeplink. Two valid policies:

### Policy (a) ENRICH

- Preserve useful original material. Target 300–500 words for new commentary when evidence supports it. Never pad a page to meet a word count.

Required content for enriched sub-page:

1. Breadcrumb + back-to-/publications link
2. Full citation block (APA 7th + DOI + journal link)
3. 2-4 paragraph original commentary: why this paper matters, key findings in plain language, methodology highlights, connections to other research, ≥2 corroborating sources cited per `~/.claude/rules/citations.md`
4. "Read full article →" outbound link as primary CTA
5. ≥3 internal links to related publications
6. Choose [structured data](https://developers.google.com/search/docs/appearance/structured-data/sd-policies) for the visible work. Distinguish editorial commentary from the paper it cites.
7. `og:image` derived from publication abstract via GPT Image 2 per-slot prompt (NEVER generic stock image)

### Policy (b) 301 REDIRECT

- Redirect retired stubs to their expanded cards, for example `/publications/legacy /publications#legacy 301`. Preserve useful existing detail pages.

### Acceptance check for publication subpage

- Confirm preserved material, original commentary, citations, links and accurate markup, or test the documented redirect and final fragment.

## Every linked PDF CV (recent-works expansion + YouTube feature embeds)

***UNIVERSAL — BUILD-BREAKING — extends "Every linked PDF"***

### Trigger

- When `_pdf_facts.json.publications[]` or `.recent_works[]` or `.projects[]` has any entry with `year >= current_year - 5`.

### Requirements

**(a)** Show up to three verified recent works near the top of the profile in reverse chronological order.

**(b)** Search [YouTube](https://developers.google.com/youtube/v3/docs/search/list) with encoded title and author, `type=video`, `videoEmbeddable=true` and `maxResults=3`. Confirm identity, permissions, captions and playback before embedding. A similarity score alone is insufficient.

**(c)** Vimeo Data API as secondary video source when YouTube returns no embeddable match.

**(d)** When no approved video exists, retain a text summary and citation. Label any separately approved explainer as illustrative.

**(e)** Include the title, year, venue where known, summary and verified destination. Explain any additional media in accessible text.

**(f)** Show up to three recent works with accessible previous and next controls. Use the paused carousel pattern above.

### Acceptance check for recent works expansion

- Verify the exact set of up to three newest approved works. Test the single-item case without carousel controls, missing media and unavailable embeds.

## Every site (digital immersive interactive experiences)

***UNIVERSAL — BUILD-BREAKING — on-page generative AI interactions for visitor engagement***

### Trigger

- Check tier-two sites with approved interactive features. Confirm the budget, audience, rollout and enabled controls before activating paid capabilities.

### Requirements

- MUST ship at least 2 of the following 8 visitor-facing interactive AI experiences.

### Available experiences

1. **Ask the Founder** — answer from approved public material with links to the cited sources. Keep conversations ephemeral unless retention is authorized.
2. **Custom infographic** — validate the topic, reserve the approved cost and scope cached results to the authorized site, request, model and brand revision.
3. **"AI Reading Companion"** — sidebar on long-form pages; visitor highlights paragraph, AI offers plain-English summary, follow-up question prompts, related publications
4. **Voice Your Question** — Offer a text input and explicit microphone start and stop controls. Return a cited text answer with optional labelled VoiceKit narration.
5. **"Interactive Citation Graph"** — D3 force-directed graph of publication co-citation network, click node to see connections, zoom/pan/filter by year or topic, links open external DOI
6. **"Personalized Reading List"** — visitor selects 2-3 interest tags, AI surfaces 5 most-relevant publications + 3 most-relevant blog posts, optional email signup
7. **Custom Audio Brief** — Offer a rate-limited VoiceKit summary of the selected topic with a transcript and a text fallback.
8. **"Live Data Visualization"** — when site has `_research.json.timeseries[]`, render interactive Vega-Lite chart with hover/filter/zoom + "Explain this trend" Claude narration button

### Implementation contract

- Each experience is a `<section data-experience="<name>">` component.
- Gates on `iteration_count` thresholds (simpler ones unlock at 2, expensive ones at 5+).
- Verify user permissions separately from [Turnstile Siteverify](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/). Reserve spend atomically before dispatch and reconcile once. [KV](https://developers.cloudflare.com/kv/concepts/how-kv-works/) is eventually consistent and unsuitable for a strict balance.

### Acceptance check for interactive experiences

- For approved tier-two experiences, exercise the real interactions. Test denied access, exhausted budgets and simultaneous retries. Verify local interactions still work without any model request.

## Every build (creativity + love + stars doctrine)

***UNIVERSAL — soft-build-influencing, not pixel-gated***

### Doctrine

- Every build pipeline prompt operates under: **creativity + love + stars — surprise, delight, wow, amaze, inspire**.

### System prompt preamble

```
"You are building a website for someone real. Bring creativity, care, and craft. Surprise them with delightful touches. Choose the more beautiful option when in doubt. The owner should see this site and feel awe — not corporate compliance. Add at least one unexpected delight per page (a clever microcopy moment, a meaningful animation, a thoughtful empty state, an interactive Easter egg, a hover-reveal, a parallax narrative beat) without sacrificing performance or accessibility. Aim for: impressive, inspirational, joyful, good-good-good. Reject anything that smells like template filler."
```

- Apply this preamble only through the approved user-controlled prompt registry. Verify the rendered prompt and preserve provider policy.

### Delight moments tracking

- `_iteration_log.json` records `delight_moments[]` — orchestrator MUST log at least N delight moments where N = `min(iteration_count + 1, 6)`.

### Advisory check for delight moments

- Logs warnings when `delight_moments.length < min(iteration_count + 1, 6)` — does NOT fail the build, gates against complacency.

**Reference**: Brian directive (2026-05-10): "I want AI to be creative + love + stars and build upgrades + recommendations + boosts that impress + wow + amaze + inspire + good-good-good so that you incorporate all the best recommendations + tips + what I've said into the ultimate, ready-to-go, repeatable-build process that steadily improves the website each time you boost it."

## Every site (gamification layer)

***UNIVERSAL — BUILD-BREAKING — owner-visible meta-layer that compounds iteration loyalty***

### Concept

- For participating sites, render the owner panel only after the server confirms site ownership. Keep owner state out of public responses and shared caches.

### Twelve mechanics (all D1-tracked)

1. **XP** follows iteration count at levels 1 Seed, 3 Sprout, 5 Bloom, 10 Apex and 20 Legend. Show an optional celebration with reduced-motion support.
2. **Owner top-bar** — fixed-bottom-right pill showing `LVL N · Next: <goody>` + "Rebuild" CTA + "Showcase rank #N"; respects `prefers-reduced-motion` + Esc-dismissable per session.
3. **Achievement registry** — `D1.achievements (id, site_id, slug, earned_at)` with seed badges: `first_build` (iter 1), `founder_mode` (iter 3 + multimedia shipped), `polished` (Lighthouse a11y+perf ≥95), `cited` (every claim APA-sourced), `federated` (ActivityPub live), `viral` (embeddable widget on 3rd-party site via referer log), `beloved` (≥100 hearts), `streaker` (4 consecutive weekly rebuilds), `patron` (premium `/create` opt-in).
4. **Streak counter** — count distinct consecutive calendar weeks in the configured time zone. Apply an approved reward once per qualifying milestone, including across retries.
5. **Showcase leaderboard** — rank only opted-in sites. Exclude private metrics and remove listings after consent withdrawal.
6. **Build credits** — validate the approved award schedule. Use a durable ledger with one entry per event and reconcile purchases only after confirmed payment.
7. **Referral loop** — resolve an opted-in referral to stable site IDs. Reject self-referrals and repeated attribution. Credit both parties once in the same transaction.
8. **Visitor hearts** — require consent for persistent identifiers, validate the vote server-side and count unique accepted votes atomically.
9. **Delight voting** — enable only with owner approval. Treat well-supported proposals as candidates for review before template adoption.
10. **Weekly streak digest** through Listmonk for subscribers with an unsubscribe link and the correct dashboard destination.
11. **Build-quality score** — normalize each measurement to [0, 1] and weight contrast, accessibility, performance, depth and craft by 25, 25, 25, 15 and 10. Leave incomplete scores unranked.
12. **Patron badge** with explicit owner opt-in. Keep tier information private by default.

### D1 schema

Apply this one-time migration only to a matching schema with `sites.id` as a text primary key. The reward ledger and eligibility checks are separate prerequisites.

```sql
ALTER TABLE sites ADD COLUMN heart_count INTEGER NOT NULL DEFAULT 0 CHECK (heart_count >= 0);
ALTER TABLE sites ADD COLUMN weekly_streak_count INTEGER NOT NULL DEFAULT 0 CHECK (weekly_streak_count >= 0);
ALTER TABLE sites ADD COLUMN build_credits INTEGER NOT NULL DEFAULT 0 CHECK (typeof(build_credits) = 'integer' AND build_credits >= 0);
ALTER TABLE sites ADD COLUMN owner_user_id TEXT;
ALTER TABLE sites ADD COLUMN last_rebuild_at TEXT;
ALTER TABLE builds ADD COLUMN budget_remaining_cents INTEGER NOT NULL DEFAULT 0 CHECK (typeof(budget_remaining_cents) = 'integer' AND budget_remaining_cents >= 0);
CREATE TABLE achievements (id INTEGER PRIMARY KEY AUTOINCREMENT, site_id TEXT NOT NULL, slug TEXT NOT NULL, earned_at TEXT NOT NULL DEFAULT (datetime('now')), FOREIGN KEY (site_id) REFERENCES sites(id), UNIQUE(site_id, slug));
CREATE TABLE referrals (referrer_id TEXT NOT NULL REFERENCES sites(id), referee_id TEXT PRIMARY KEY NOT NULL REFERENCES sites(id), created_at TEXT NOT NULL DEFAULT (datetime('now')), CHECK (referrer_id <> referee_id));
```

### Acceptance check for gamification layer

- Compare owner, unrelated account and signed-out responses. Check that only the owner sees the panel, including after a shared-cache request.
- Confirm a listing appears only after opt-in and disappears after withdrawal.
- Assert achievements query for current site returns ≥1 row (`first_build` at minimum).

**Reference**: Brian directive (2026-05-10) "Tell us how we can gamify projectsites.dev."

## Every site (1337 LAYER #1 — Konami dev console)

***UNIVERSAL — BUILD-BREAKING — owner-flex pure-CSS+vanilla-JS***

### Concept

- Every published site MUST ship the Konami-code dev console (↑↑↓↓←→←→BA) — hidden owner-flex overlay materializing a translucent terminal pinned bottom-left.

### Styling

```css
position: fixed;
backdrop-filter: blur(12px);
border: 1px solid var(--accent);
font-family: 'JetBrains Mono';
```

### Four read-only inspectors

1. **`build_id`** from `<meta name="build-id">`
2. **`iteration_count` + `applied_goodies[]`** from `<meta name="iteration-state" content='{...}'>`
3. **`delight_moments[]` registry** from `<meta name="delight-moments" content='[...]'>`
4. **Live performance** from [navigation timing](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceNavigationTiming) for initial response and DOM events, and a buffered [LCP observer](https://developer.mozilla.org/en-US/docs/Web/API/LargestContentfulPaint) when supported. Label unavailable metrics.

- Follow the [dialog keyboard pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/). Provide a labelled close control, Escape dismissal and focus restoration.
- Ignore text inputs and composing events. Reset on wrong keys or a 2.5-second timeout. Provide an accessible alternative trigger.
- Ships at `apps/project-sites/public/scripts/konami-console.js` (≤4KB gzipped, vanilla — NO framework).
- HTML stub auto-included in every generated template `<head>`: `<script defer src="/_assets/konami-console.js"></script>`.
- ARIA-live region for activation toast: "🎮 dev console armed".

### Acceptance check for konami console

- Open and dismiss the inspector twice by keyboard. Check focus restoration, missing performance entries and absence of duplicate handlers or private data.

**Reference**: Brian directive (2026-05-10) "Okay, implement all of your top recommendations" — #1 of 1337 brainstorm.

## Every site (1337 LAYER #2 — live SSE build stream)

***UNIVERSAL — BUILD-BREAKING — visitor-facing transparency***

### Endpoint

- Stream approved build progress at `/build/:slug/live`. Limit public events to approved fields and keep private logs and owner actions out of the feed.

### SSE message shape

```
event: build_progress
data: {"phase":"research","step":"index","elapsed_ms":120,"percent":5}

```

### Worker route (`apps/project-sites/src/routes/live_stream.ts`) MUST

- Verify slug exists + build in transient state (status IN `building|generating|imaging|uploading|collecting`).
- Serve UTF-8 `text/event-stream` with `Cache-Control: no-cache`. End each event with a blank line. See [SSE framing and lifecycle](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events).
- Allow one poll at a time. Cancel pending work and release timers on disconnect, completion, failure or timeout.
- Close on terminal status or a ten-minute cap. On reconnect, replay a safe terminal state or resume by event ID without duplicating progress.
- Emit `build_complete` with the public destination and elapsed time. Keep award and account details private.
- Emit a public failure category on failure. Keep private diagnostics in the owner dashboard.

### Client integration

- Subscribe with EventSource. Call the instance method `EventSource.close()` on completion, failure, timeout or view teardown. Offer a status link on errors.

### Acceptance check for live build stream

- Inspect the actual stream and browser. Check the first event within the two-second target, reconnect after interruption, and verify no more polls or reconnects after termination.

**Reference**: Brian 1337 brainstorm rec #2.

## Every site (1337 LAYER #3 — build-replay scrubber)

***UNIVERSAL — BUILD-BREAKING — historical iteration timeline***

### Trigger

- Every site at `iteration_count >= 2`.

### Requirements

- MUST ship `/showcase/:slug/replay` route rendering a horizontal scrubber timeline replaying visual evolution across every iteration.
- R2 stores `sites/<slug>/iter-<N>/screenshot-1280.jpg` (1280×720 JPEG ≤180KB) per build via Playwright pre-deploy snapshot.
- D1 `iteration_snapshots (id, site_id, iteration, screenshot_r2_key, taken_at, lighthouse_perf, lighthouse_a11y, delight_count, applied_goodies_json)`.
- Label the range control and expose the selected date and iteration. Load the current and adjacent frames on demand. Provide keyboard controls, text summaries and a pause button. Start paused.

### Acceptance check for build replay

- For each approved iteration, test the snapshot, scrubber and missing-frame fallback. Confirm private screenshots never enter the public replay.

**Reference**: Brian 1337 brainstorm rec #11.

## Every site (1337 LAYER #4 — AI-narrated changelog)

***UNIVERSAL — BUILD-BREAKING — iteration → audio storytelling***

### Trigger

- Every build at `iteration_count >= 2`.

### Pipeline

**(a)** Post-deploy step diffs `_iteration_log.json[N-1]` vs `[N]`, extracting `applied_goodies`, `delight_moments`, content depth, and Lighthouse deltas into `_changelog_brief.json`.

**(b)** Claude generates 60-90s second-person narration script with brand voice + Flesch ≥60 per `~/.claude/rules/copy-writing.md`.

**(c)** Render the approved script through VoiceKit with licensed narration. Label synthetic audio and retain the text fallback.

**(d)** Audio cached at `sites/<slug>/iter-<N>/changelog.mp3` in R2 with `?v=<build_id>` cache buster.

**(e)** Script text persisted at `sites/<slug>/iter-<N>/changelog.txt` for accessibility + AI search indexing.

- Owner dashboard renders compact audio player on iteration card: `<audio controls preload="metadata">` + transcript expander.
- Public showcase replay scrubber optionally plays changelog audio narrating each iteration.
- Measure actual duration, size and cost against the approved budget.

### Acceptance check for changelog audio

- When `iteration_count >= 2`: assert R2 contains `iter-<N>/changelog.mp3` + `changelog.txt`, AND dashboard `/dashboard/<slug>` renders `<audio>` with `data-changelog-iter` attribute.

**Reference**: Brian 1337 brainstorm rec #13.

## Every site (1337 LAYER #5 — diff-as-art generative artwork)

***UNIVERSAL — BUILD-BREAKING — AST diff → PWA wallpaper***

### Trigger

- Every build at `iteration_count >= 2`.

### Pipeline

**(a)** Post-build git-diff between iteration tags produces `_diff_stats.json = {files_changed, additions, deletions, churn_score, file_tree_diff[]}`.

**(b)** Deterministic generator (`generateDiffArt(stats, brand_colors)` in `apps/project-sites/src/services/diff_art.ts`) seeds canvas at three dimensions:

- 1080×1920 (portrait phone wallpaper)
- 2400×1260 (desktop wallpaper)
- 1200×630 (OG card)

- Brand primary/secondary/accent colors; additive lines = bright strokes, deletions = dark strokes, file tree → spiral geometry.

**(c)** Output saved at `sites/<slug>/iter-<N>/art-{phone,desktop,og}.png` in R2.

**(d)** Offer download and share actions. Test `navigator.canShare` for the files, call `navigator.share` on a user gesture and preserve the download fallback when sharing is unavailable or cancelled.

**(e)** PWA `share_target` accepts incoming images so visitors can fork derivative pieces.

- Each piece seeded by `sha256(slug + iteration + brand_primary)` — deterministic + reproducible.

### Acceptance check for diff art

- Verify dimensions for all three outputs. Exercise supported sharing, cancellation and download without Web Share.

**Reference**: Brian 1337 brainstorm rec #15.

## Every site (1337 LAYER #6 — hidden owner /_terminal)

***Owner-only diagnostics for approved sites.***

### Concept

- When an approved owner inspector exists, expose only the minimum sanitized read-only build snapshot. Verify account and site ownership server-side for every operation.
- Return a generic denial to unrelated or signed-out visitors. Keep owner responses private and uncached.

### UI

- Offer an accessible read-only report with a labelled file list, keyboard navigation and a close action.

### Read-only operations

- Use a fixed list of structured views for approved file excerpts, release differences, cached quality reports and sanitized owner events.
- Keep rebuilds and spending in a separate confirmed dashboard workflow. Record the acting owner, site and operation without raw command text.

### Acceptance check for owner terminal

- Check owner and unrelated-account fixtures. Confirm the inspector contains no environment files, raw logs, secrets or write controls.

**Reference**: Brian 1337 brainstorm rec #37.

## Every site (1337 LAYER #7 — Server-Timing per skill)

***UNIVERSAL — BUILD-BREAKING — observability flex***

### Requirements

- Publish only approved aggregate [Server-Timing](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Server-Timing) metrics. Keep provider, infrastructure and account details in private measurements.
- Example public header `Server-Timing: render;dur=12, total;dur=16`. Use milliseconds.

### Internal measurements when applicable

- `site_resolve;dur=...;desc="KV lookup + D1 fallback"`
- `r2_fetch;dur=...;desc="Static asset"`
- `template_render;dur=...;desc="..."`
- `ai_inference;dur=...;desc="<model>"`
- `validation;dur=...;desc="..."`
- `auth;dur=...;desc="Clerk verify"`
- `analytics;dur=...;desc="PostHog enqueue"`
- Measure total elapsed time on a monotonic clock. Parallel operations can overlap.

### Implementation

- `apps/project-sites/src/middleware/server_timing.ts` exports `serverTimingMiddleware()` exposing `c.set('timings', new Map())` for handlers.
- Every service helper (`getSite`, `fetchR2`, `renderTemplate`, `callLLM`, `verifyTurnstile`, `checkRateLimit`) MUST call `c.get('timings').set(name, perf - start)` after its work.
- Build pipeline workflow emits `Server-Timing` too from `/api/internal/build-status`.

### Acceptance check for server timing

- For instrumented routes check finite nonnegative durations, measured totals and the public allowlist. Include a cached response and overlapping operations.

**Reference**: Brian 1337 brainstorm rec #45.

## Every site (1337 LAYER #8 — audio-reactive hero)

***UNIVERSAL — BUILD-BREAKING — Web Audio analyser → hero shader***

### Trigger

- Every site at `iteration_count >= 3` whose `_brand.json.has_founder_audio === true`.

### Requirements

- MUST ship audio-reactive hero — `<canvas>` background responding to founder's voice or site's audio brief via Web Audio analyser.
- Hero contains `<audio data-hero-audio src="..." preload="metadata">` with play button overlay.
- On play: `AudioContext.createAnalyser()` taps audio stream; `getByteFrequencyData(buffer)` drives brand-colored particle field on `<canvas>` layered behind hero text.
- Renderer at `apps/project-sites/public/scripts/audio-hero.js` (≤6KB gzipped, vanilla, pure 2D canvas): particle count by mid-band amplitude, hue by treble peak, gravity by bass peak.
- Respects `prefers-reduced-motion` (static brand-gradient instead).
- Start or resume audio on a [user gesture](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices). Keep mute usable without storage. Stop animation when paused, hidden or unmounted.
- Safari iOS fallback: cached frequency snapshot as static frequency bars.

### Acceptance check for audio reactive hero

- When `iteration_count >= 3` AND audio exists: assert hero contains `<canvas data-audio-hero>` + `<audio data-hero-audio>` + `<script src*="audio-hero">` AND `prefers-reduced-motion` CSS rule present.

**Reference**: Brian 1337 brainstorm rec #46.

## Every site (founder personal-brand multimedia profile)

***UNIVERSAL — BUILD-BREAKING — when one founder dominates the source***

### Trigger

- When founder name appears in `>50%` of source page bios/bylines/author lists OR is org's sole named individual in `/about`/`/team`/`/leadership`.

### Requirements

- Rebuild MUST upgrade `/about` from generic org page into full multimedia personal-brand profile.

### Approved sections in display order

**(a) Hero band** — approved portrait or text alternative, name, verified credentials and a short introduction.

**(b) CV timeline** — interactive vertical chronology from `_pdf_facts.json` OR scraped from source `/about`/`/cv`/LinkedIn

**(c) Research focus** — 3-5 thematic clusters with iconography, each linking to relevant publications

**(d) Publications carousel** — top 6 publications by citation count or recency per "Every publication card" enrichment rule

**(e) Speaking + media** — talks, interviews, podcast guest appearances aggregated via Exa search

**(f) Press kit downloads** — high-res headshot + bio (50w/150w/500w variants) + logo lockup

**(g) Multimedia** from iteration three may include a labelled VoiceKit biography with transcript, captioned video and a sourced career infographic.

**(h) Contact and social** — link only public channels approved by the subject. Provide meaningful labels.

### Acceptance check for founder multimedia profile

- Verify the subject’s approval and compare each visible claim with its source. Omit unsupported sections and preserve a usable profile without multimedia.

## Every site rebuild (TEMPLATE LEVERAGE #1 — mandatory clone-first)

***UNIVERSAL — BUILD-BREAKING — 10-min build target***

### Requirements

- Resolve an approved release of `template.projectsites.dev` once. Fetch the immutable version manifest and verify `template_digest` against the trusted release record before generation. Reuse the recorded version for subsequent builds unless an upgrade is approved.

### Template ships full production-ready shell with

- Routing skeleton, Tailwind tokens (`--brand-primary`/`--brand-secondary`/`--brand-accent`/`--font-heading`/`--font-body`)
- Components: hero/about/team/services/blog-grid/contact/footer
- Validators, SW+manifest stubs, Analytics+Sentry+PostHog snippets
- Per-route metadata helper, JSON-LD generators, sitemap+robots+humans+well-known/security.txt
- Approved Stripe donation, scheduling and VoiceKit components with working fallback links
- Konami console + audio-reactive hero scripts pre-bundled

### Generation reduces to

1. Brand-token swap
2. Content slot fill from `_research.json`
3. Per-route copy + JSON-LD synthesis
4. Media slot fill from Media Slot Manifest

- Compute-bound time floor: research (3min) + brand extraction (1min) + content synthesis (3min) + media fill (2min) + validators+deploy (1min) = ~10min.
- NEVER scaffold from zero — reserved for `template.projectsites.dev` itself.

### Acceptance check for template leverage

- Compare the version, commit and digest with the selected release manifest. Reject mixed versions or modified assets even when the version string matches.
- Assert build duration ≤ 15min (10min target, 15min hard cap including 1 retry).

**Reference**: Brian directive (2026-05-10) "leverage template.projectsites.dev to really be done in about 10 minutes".

## Every site rebuild (TEMPLATE LEVERAGE #2 — brand-token-first overlay)

***UNIVERSAL — BUILD-BREAKING***

### Requirements

- After template clone, FIRST generation step MUST emit `_brand_tokens.css` overlay rewriting:
  - `--brand-primary`/`--brand-secondary`/`--brand-accent`
  - `--bg-primary`/`--bg-elevated`
  - `--text-primary`/`--text-muted`
  - `--font-heading`/`--font-body`
  - `--radius-card`/`--shadow-elevation`
- Generation tasks downstream NEVER hardcode hex/font-family values — reference tokens only.

### Acceptance check for brand tokens overlay

- Assert `dist/assets/brand-tokens.css` exists + contains every required CSS custom property.
- Assert `grep` of `dist/**/*.{html,css,js}` finds ZERO inline hex colors outside `brand-tokens.css` (whitelist: og-image PNG generators + branded SVG icons in `_brand.json.brand_svg_inline_whitelist[]`).

**Reference**: prompt-improvements brainstorm rec #2 (2026-05-10).

## Every site rebuild (TEMPLATE LEVERAGE #3 — content-slot JSON only)

***UNIVERSAL — BUILD-BREAKING***

### Requirements

- Validate `_content_slots.json` against the selected release’s `_slot_schema.json` before rendering. Never fetch an unpinned schema.

### Slot schema is a Zod-validated map

```text
{
  "hero.headline": "string ≤80chars",
  "hero.subhead": "string ≤160chars",
  "hero.cta_primary.label": "string ≤24chars",
  "hero.cta_primary.href": "url",
  "about.body_md": "markdown ≤800chars",
  "team[]": "Person[]",
  "publications[]": "Publication[]",
  "testimonials[]": "Testimonial[]",
  "faq[]": "QAItem[]",
  "process_steps[]": "Step[]",
  ...
}
```

- Template renderer ingests JSON + brand-tokens + media manifest + research corpus → renders deterministic HTML.

### Acceptance check for content slots

- Assert every slot defined in schema has a value (no nulls, no empty strings) OR is explicitly marked `optional: true`.

**Reference**: prompt-improvements brainstorm rec #3 (2026-05-10).

## Every site rebuild (TEMPLATE LEVERAGE #4 — diff-patch iteration)

***UNIVERSAL — BUILD-BREAKING — repeat builds patch, not regenerate***

### Requirements

- Every rebuild at `iteration_count >= 2` MUST run in diff-patch mode:
  1. Load `_content_slots.json` + `_brand_tokens.css` from previous iteration
  2. Identify slots whose source data CHANGED or which a goody mutates
  3. Regenerate ONLY those slots; leave everything else identical
- Hash canonical slot inputs including source revision, referenced media, locale, prompt, model, schema and template digest. Invalidate dependent slots after changes or removals.

### Acceptance check for diff patch iteration

- Compare regenerated and skipped IDs with the exact changed dependency set. Test zero changes, a single edit, deletion and a template change affecting every slot.

**Reference**: prompt-improvements brainstorm rec #4 (2026-05-10).

## Every site rebuild (TEMPLATE LEVERAGE #5 — template-version pinning + changelog)

***UNIVERSAL — BUILD-BREAKING***

### Requirements

- Every build's `_build_metadata.json` MUST include: `template_version: "<semver>"`, `template_commit_sha: "<git>"`, `template_changelog_since_last_build: [...]` (when iteration ≥ 2).
- Downstream sites do NOT auto-upgrade when `template.projectsites.dev` master advances — owner must explicitly opt-in via dashboard "Upgrade to template v<X>" CTA (with diff preview).
- Notify subscribed owners of available upgrades. Require an explicit confirmed choice after the diff preview before changing a pin.

### Acceptance check for template version pinning

- Assert `_build_metadata.json.template_version` matches a real entry in R2 `templates/projectsites/versions/<v>/manifest.json`.
- Assert version is NOT silently bumped (current === previous unless `_iteration_log.json[current].template_upgrade_intentional === true`).

**Reference**: prompt-improvements brainstorm rec #5 (2026-05-10).

## Every site rebuild (TEMPLATE LEVERAGE #6 — slot-level prompt caching)

***UNIVERSAL — BUILD-BREAKING***

### Requirements

- Group eligible requests by model and stable prefix. Keep shared instructions and schema consistent and place changing slot content last.
- Apply only cache controls supported by the active provider. Keep project-specific material scoped to its authorized context.
- Compare a cold request, an identical prefix with new slot data and a changed prefix. Record model, token counts, latency and available usage fields.
- Estimate savings from measured usage and current prices. Treat missing usage as unknown.

### Acceptance check for slot prompt caching

- Confirm cache misses preserve validated output behavior. Compare read and creation counts separately where available.

**Reference**: prompt-improvements brainstorm rec #6 (2026-05-10).

## Every site rebuild (TEMPLATE LEVERAGE #7 — template-is-a-living-product)

***UNIVERSAL — BUILD-BREAKING — every build feeds template improvements upstream***

### Requirements

- Every build whose `delight_moments[]` contains a NEW moment (not in `templates/projectsites/delight_moments_catalog.json`) MUST emit `_template_improvement_proposal.json`.

### Proposal schema

```ts
{ slug, source_site, description, generalization_pattern, suggested_template_file, snippet, evidence_screenshot_r2_key }
```

- Aggregate repeated proposals for internal review. Share sanitized evidence externally only when explicitly authorized.

### Acceptance check for template improvement pipeline

- When `delight_moments[]` contains new entries vs prior iteration: assert `_template_improvement_proposal.json` exists with ≥1 proposal AND each proposal has `evidence_screenshot_r2_key` resolving to a real R2 object.

**Reference**: prompt-improvements brainstorm rec #7 (2026-05-10).

## Every site rebuild (TEMPLATE LEVERAGE #8 — template pre-warm cache)

***UNIVERSAL — BUILD-BREAKING***

### Requirements

- Preload only the approved version during research. Bound cache bytes and concurrency. Verify each asset digest before use and isolate entries by release.
- Compare cold and warm timings on matching inputs. On a miss, load the verified asset directly.

### Acceptance check for template prewarm

- Assert `_build_metadata.json.template_prewarm_duration_ms` exists + < 90000.
- Assert research phase + template prewarm complete within the same wall-clock window (parallel, not sequential).

**Reference**: prompt-improvements brainstorm rec #8 (2026-05-10).

## Every site rebuild (CINEMATIC FLOOR #1 — immersive hero with accessible fallbacks)

***UNIVERSAL — BUILD-BREAKING — every site, no exceptions***

### Requirements

- Choose an approved treatment with a static fallback. Preserve text and actions when motion is reduced, playback is blocked or data is constrained.

### Allowed treatments

**(a) Full-screen video** — autoplay+muted+playsinline+loop H.264 MP4 ≤4MB OR HLS stream, `<source type="video/webm">` fallback, 16:9 desktop / 9:16 mobile (sourced from Veo 3.1 OR Kling 3.0 / Runway Gen-4.5 OR HeyGen OR original site's video assets OR Pexels free 4K library)

**(b) WebGL/Canvas particle field** — Three.js OR vanilla WebGL shader at 60fps, `prefers-reduced-motion` → static gradient fallback, GPU memory ≤256MB

**(c) Scroll-driven cinematic** — `scroll-timeline: --hero` CSS transitioning through 3-5 layered images with parallax + opacity easing

### Hero MUST also include

- Animated headline (typewriter OR fade-up-stagger OR text-mask reveal)
- Micro-interactive CTA (magnetic hover OR ripple-on-hover)
- Brand badge/logo lockup

### Acceptance check for cinematic hero

- Verify the chosen video, canvas or scroll treatment plays as intended, pauses on request and leaves readable content when media is blocked or motion reduced.
- Assert hero height ≥ 90vh on desktop.

**Reference**: prompt-improvements brainstorm rec #29 (2026-05-10) + Mission Doctrine "cinematic_floor" mandate.

## Every site (CINEMATIC FLOOR #2 — section transitions with scroll-driven animation)

***UNIVERSAL — BUILD-BREAKING***

### Requirements

- Enhance visible sections with supported scroll animations. Keep content visible when observers, scripts or timeline support are missing.
- Allowed entrance treatments: fade-up-stagger (children fade up 12px, 80ms stagger), reveal-mask (`clip-path inset 0→0%`), parallax-slide (background-position vs scroll), pin-and-reveal.
- Forbidden: pop-in (instant appear), bounce (childish), spin (cliché).
- Duration: 600ms cap per `~/.agentskills/11-motion-and-interaction-system/build-breaking-rules.md`.

### Acceptance check for section transitions

- Disable scripts and request reduced motion separately. Verify every section remains readable and focusable controls remain reachable.
- Assert no two adjacent sections share the same treatment.

**Reference**: prompt-improvements brainstorm rec #30 (2026-05-10).

## Every site (CINEMATIC FLOOR #3 — typography must breathe)

***UNIVERSAL — BUILD-BREAKING***

### Requirements

- **H1 font-size**: `clamp(2.5rem, 6vw + 1rem, 7rem)`
- **H1 line height** should fit the typeface, wrap without collisions and tolerate text spacing overrides.
- **Body line-length**: ≤75ch via container queries
- **Body line-height**: 1.6-1.75
- **Vertical rhythm**: `:where(h1+*, h2+*, h3+*)` adjacent-sibling spacing
- **Text-wrap**: `balance` on headings, `pretty` on body paragraphs
- **Font-feature-settings**: `'ss01', 'cv11'` (or font-specific alternates) for variable fonts

### Acceptance check for cinematic typography

- Assert H1 computed font-size at 1920px ≥ 64px.
- Compare computed body line height in pixels divided by computed font size in pixels with the allowed ratio. Verify increased text spacing and zoom without clipping.
- Assert `text-wrap` rule present in CSS for `h1, h2, h3` OR `p`.

**Reference**: prompt-improvements brainstorm rec #31 (2026-05-10).

## Every site (CINEMATIC FLOOR #4 — color depth + gradient meshes)

***UNIVERSAL — BUILD-BREAKING***

### Requirements

- MUST include ≥1 multi-stop conic/radial gradient OR mesh-gradient (`background: conic-gradient(...)` + `background-blend-mode: screen|overlay|multiply`) in hero OR feature section — flat single-color backgrounds across entire site = BUILD FAIL.
- Use OKLCH/OKLab color space for perceptually uniform gradients, `color-mix(in oklch, ...)` for derived shades, `background-color: light-dark(...)` for theme-adaptive surfaces.

### Acceptance check for color depth

- Assert `dist/**/*.css` contains ≥1 `conic-gradient` OR `radial-gradient` with ≥3 color stops OR ≥1 mesh-gradient SVG `<filter>`.
- Assert ≥1 `oklch(` OR `oklab(` OR `color-mix(` usage.

**Reference**: prompt-improvements brainstorm rec #32 (2026-05-10).

## Every site (CINEMATIC FLOOR #5 — custom cursor + micro-cursors)

***UNIVERSAL — BUILD-BREAKING — desktop only***

### Requirements

- Every site on `(pointer: fine)` desktop MUST ship custom cursor layer: small accent-colored dot follower + outer ring, scales 1.0→1.6 on hover over interactive elements, transforms to contextual glyph (arrow on links, `+` on images, text-caret on text fields).
- Vanilla JS ≤2KB; single `<div data-cursor>` + `<div data-cursor-ring>` positioned `fixed`, driven by `requestAnimationFrame` on `mousemove`.
- NEVER on touch devices (`@media (pointer: coarse)` disables); respects `prefers-reduced-motion` (degrade to default OS cursor).

### Acceptance check for custom cursor

- Keep the native cursor and keyboard focus visible. Set decorative layers to `pointer-events: none` and verify links and text selection still work.
- Check touch, coarse pointer and [reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion) modes disable the effect and stop the rendering loop.

**Reference**: prompt-improvements brainstorm rec #33 (2026-05-10). Supersedes "click ripple only — no cursor follower" rule in `11-motion-and-interaction-system/build-breaking-rules.md`.

## Every site (CINEMATIC FLOOR #6 — sound design opt-in)

***UNIVERSAL — BUILD-BREAKING — single audible toggle, no autoplay***

### Requirements

- Every site MUST ship optional sound design — UI clicks, hover chimes, success tones, scroll whooshes — gated behind a single header/footer 🔊 toggle defaulting OFF (autoplay forbidden).
- Web Audio API plays per-event samples sourced from royalty-free libraries bundled in R2 at `templates/projectsites/sound-kit/v1/{click,hover,success,scroll,reveal}.mp3` (each ≤8KB, MP3 32kbps mono).
- Store the sound preference only when permitted. Keep the toggle functional if storage fails and honor reduced motion by keeping effects off.

### Acceptance check for sound design

- Check the toggle state, silence before consent, playback after activation, mute and blocked storage. Avoid fetching optional sounds before activation.
- Assert `prefers-reduced-motion` media query overrides preference.

**Reference**: prompt-improvements brainstorm rec #34 (2026-05-10).

## Every site (MISSION DOCTRINE — DELIGHT #1 — goody-queue delight floor per iteration)

***UNIVERSAL — BUILD-BREAKING***

### Requirements

- Use the 20-entry queue above. Record applied entries and reasons for skips. The count of decorative touches is advisory.
- Stop after one pass through the queue when all remaining entries are ineligible. Never spend on a skipped entry.

### Acceptance check for goody queue consumption

- Check each applied improvement against its source ID, or verify documented ineligibility and queue exhaustion.

**Reference**: prompt-improvements brainstorm rec #41 (2026-05-10).

## Every site (MISSION DOCTRINE — DELIGHT #2 — unexpected 404 + 500 experience)

***UNIVERSAL — BUILD-BREAKING***

### Requirements

- Give both error states a branded illustration or original interactive treatment. Preserve clear recovery actions without scripts or media.

### 404 MUST include

- Show a clear heading, illustration, homepage action and useful links. Offer search only when the destination handles the query.

### 500 MUST include

- Give a truthful message, a safe reference code and recovery steps. Claim notification only after verified delivery.

### Acceptance check for error experience

- Assert 404 + 500 contain `[data-error-illustration]` OR `<svg data-error-art>` OR `<canvas data-error-mini-game>` AND CTA buttons present.

**Reference**: prompt-improvements brainstorm rec #42 (2026-05-10).

## Every site (MISSION DOCTRINE — DELIGHT #3 — Konami easter egg escalation)

***UNIVERSAL — BUILD-BREAKING — iteration ≥ 5 unlocks more***

### Requirements

- From iteration five, offer an approved extra interaction with a labelled control. Limit character shortcuts to focused components or provide a way to disable or remap them.
- Easter eggs themed to site domain: medical/non-profit = gentle whimsy; portfolio = dev-flex shortcuts; local business = brand mascot.
- Each egg registers as a `delight_moments[]` entry.

### Acceptance check for easter egg escalation

- Exercise the extra interaction and its keyboard alternative. Verify typing in inputs does not activate it and disabled shortcuts remain inactive.

**Reference**: prompt-improvements brainstorm rec #43 (2026-05-10).

## Every site (MISSION DOCTRINE — DELIGHT #4 — post-deploy evidence GIF)

***UNIVERSAL — BUILD-BREAKING***

### Requirements

- Every successful build MUST generate a 1080×1920 (9:16 portrait) MP4 + GIF screen-recording: homepage hero → scroll → CTA → footer at 1.5× speed.
- Configure [Playwright recording](https://playwright.dev/docs/videos) with both `viewport` and `recordVideo.size` set to the target size. Retain the video handle, await context closure, then transcode the saved recording. Verify both output formats and dimensions.
- Saved to `sites/<slug>/iter-<N>/deploy-walkthrough.{mp4,gif}` in R2 (≤2MB each).
- Offer playback on request, a static preview and a text summary. Check the recording for private content before sharing it with any audience.

### Acceptance check for deploy walkthrough

- Assert R2 contains `.mp4` + `.gif`, both ≤2MB, dashboard renders `<video data-walkthrough>`.

**Reference**: prompt-improvements brainstorm rec #44 (2026-05-10).

## Every site (MISSION DOCTRINE — DELIGHT #5 — personalized owner greeting)

***Owner-only welcome when personalization is enabled.***

### Requirements

- For a verified returning owner, show a concise greeting with approved iteration and visitor metrics. Omit unavailable values.
- Owner-only — public visitors never see it.
- Verify ownership on the server. Send personalized responses with `Cache-Control: private, no-store` and exclude them from shared caches.

### Acceptance check for owner greeting

- Assert owner-visiting fixture sees `[data-owner-greeting]`; non-owner fixture does NOT.

**Reference**: prompt-improvements brainstorm rec #45 (2026-05-10).

## Every site (MISSION DOCTRINE — DELIGHT #6 — revisitor detection + subtle evolution)

***UNIVERSAL — BUILD-BREAKING***

### Requirements

- When enabled with permission, use a minimal local returning-visitor marker. Avoid visit histories and provide a reset.
- Offer two equivalent hero variants. Preserve the default on denied or unavailable [local storage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage), and avoid autoplay or hiding core content.
- NEVER show "Welcome back" to first-time visitors.

### Acceptance check for revisitor evolution

- Test first visit, repeat, reset and failed reads and writes. Verify the returning variant only after a prior permitted visit and keep navigation stable.

**Reference**: prompt-improvements brainstorm rec #46 (2026-05-10).

## Every prompt run (PROMPT MECHANICS #1 — concurrent tool calls default)

***UNIVERSAL — BUILD-BREAKING***

### Requirements

- Batch independent calls within authorized capacity. Preserve dependencies and one owner per change.
- Parallelize research, extraction and validation where safe. Bound fan-out by available workers, provider limits and shared resources.
- Serialize conflicting writes. Respect cancellation and apply bounded [backoff](https://developers.openai.com/api/docs/guides/rate-limits/) for transient rate limits.

### Acceptance check for concurrent tool call discipline

- Inspect start and finish times, peak concurrency and dependency order. Verify single-worker operation, throttling, failure and cancellation.

**Reference**: prompt-improvements brainstorm rec #47 (2026-05-10) + `~/.claude/CLAUDE.md` "Parallelization" mandate.

## Every prompt run (PROMPT MECHANICS #2 — system-prefix cache breakpoints explicit)

***UNIVERSAL — BUILD-BREAKING***

### Requirements

- For [Anthropic caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching), choose automatic caching or explicit breakpoints for reusable content when the model supports them.
- For [OpenAI caching](https://developers.openai.com/api/docs/guides/prompt-caching/), preserve matching prefixes. Verify model eligibility and minimum lengths before interpreting misses.

### Acceptance check for cache breakpoints

- Record cache controls and reported usage for eligible requests. Mark unsupported metrics unavailable.
- Compare warm and cold requests without requiring a universal hit ratio or breakpoint count.

**Reference**: prompt-improvements brainstorm rec #48 (2026-05-10) + `~/.claude/rules/prompt-cache.md`.

## Every prompt run (PROMPT MECHANICS #3 — structured-output JSON schema enforcement)

***UNIVERSAL — BUILD-BREAKING***

### Requirements

- For supported [OpenAI structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs/), use `text.format` for Responses or `response_format` for Chat Completions.
- For [Anthropic JSON outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs), use `output_config.format` on supported models. Verify the provider schema subset before dispatch.
- Handle refusal, incomplete output and parse errors before [Zod validation](https://zod.dev/basics). Persist only a successful `safeParse` result after checking the underlying facts.

### Acceptance check for structured outputs

- Exercise a valid slot, a refusal, truncated JSON, missing fields and plausible but unsupported claims.
- Verify rejected attempts preserve the previous approved slot and never enter the publication queue.

**Reference**: prompt-improvements brainstorm rec #49 (2026-05-10).

## Every prompt run (PROMPT MECHANICS #4 — self-critique loop until convergence)

***UNIVERSAL — BUILD-BREAKING***

### Requirements

- Check every slot for source accuracy, brand voice, readability and banned phrases. Record acceptance, score and actionable issues. Require an independent evidence check for factual claims.
- Allow up to three revisions within budget. Stop early on repeated failures and route unresolved content for review.

### Acceptance check for self critique loop

- Verify each persisted slot has a matching accepted critique for that revision, a score of at least 75 and no unresolved factual issues. Reject stale critiques.

**Reference**: prompt-improvements brainstorm rec #50 (2026-05-10) + Zero Recommendations gate.

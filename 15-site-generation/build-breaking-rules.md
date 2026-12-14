---
name: "15 build-breaking site-rebuild rules"
description: "Site rebuild acceptance checks for content preservation, migrations, design, media, interactive features and typed generation."
metadata:
  version: "1.1.0"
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

Adapted from the May 2026 rebuild rules. Apply each check to its stated trigger and the approved project scope.

- Acceptance checks describe outcomes. Verify the consuming project implements any example paths, routes and components before using them.
- Record the tested revision, route, expected result, observation and evidence. Mark unavailable checks unverified and document exclusions.
- Preserve the full authorized source inventory. Respect [crawler directives](https://www.rfc-editor.org/rfc/rfc9309.html), rate limits and rights to republish. Record unavailable items for follow-up.
- For motion and media, check [WCAG 2.2](https://www.w3.org/TR/WCAG22/) with keyboard input and reduced motion. Include pause controls, captions, transcripts and static alternatives as applicable.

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

- Use original logo+favicon whenever any path above resolves. Brand equity > AI novelty — NEVER replace real logos with AI-generated ones; generation is LAST RESORT.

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

- Ship `original_image_count × 1.4` minimum (`× 2.0` typical).
- Augment via GPT Image 2 (primary), Pexels, Pixabay, Google CSE.
- Feature linked PDFs prominently (e.g. team CVs on `/about`).

### Post-build vision pass

- Compare the rendered page with its source in Codex → classify gaps as `local-skill | universal-skill | template | one-off` → auto-edit appropriate file with dated incident citation → push template repo same prompt.

## Every site rebuild (full-corpus mandate)

***DEFAULT IS KEEP EVERY ORIGINAL PAGE***

### Crawler scope

Crawler MUST enumerate the source's complete URL set:

- `sitemap.xml` → `robots.txt` → HTML link graph BFS
- CMS-specific index pages: `/blog`, `/news`, `/press`, `/portfolio`, `/projects`, `/team`, `/services`, `/case-studies`, `/publications`, `/events`, `/awards`, `/recipes`, `/locations`, `/products`
- Squarespace `/config/pages`, WP `wp-sitemap-posts-*.xml`, Wix `_api/v1/sitemap.xml`
- Wayback fallback

- Account for every authorized URL, including pages beyond top-level navigation.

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

- Schema: `(src/poster/duration/dims/transcript-if-available)`. Consumed by template's `<VideoEmbed>` component (lazy-load, poster-first, captions if VTT exists). Hero videos preserve their slot when source uses one.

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

1. `pdftotext` → structured-fact extraction (LLM with strict JSON schema)
2. `_pdf_facts.json` keyed by URL BEFORE Phase 1 build

### CV as picture-of-the-soul

- Every position, education, publication, grant, award, project becomes a structured fact available to all generation prompts.
- CVs render as interactive Timeline component on `/about` (or new `/cv` route): vertical chronology, year markers, expandable role/event cards with concise summary + hyperlinks, in-viewport fadeIn, supplementary metadata with ≥7:1 contrast.

### Web-research enrichment per timeline node

- Via Exa/Tavily/Perplexity — find related papers, institution pages, news mentions — include all as outbound links.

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
- Section uses brand-accent-tinted bg with subtle gradient OR solid bg-secondary band — visually distinct from neighboring sections.

- NEVER ship a non-profit/SaaS/service site without stat-rollup when stats exist.

### Acceptance check for stat counter section

- For sites with `_research.json.stats[].length >= 3`, assert `dist/index.html` contains `<section data-section="stats">` with ≥3 `[data-stat-counter]` children AND each counter has `data-stat-end` numeric attribute.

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

- Import EVERY post (no "import top 10 latest" — import all 120+, all 500+, all 2000+).
- Pagination 12-24 per page, total count visible, infinite-scroll OR numbered pages with prev/next/first/last.
- Each post: full metadata + BlogPosting JSON-LD, author byline + publish date + tags + categories + reading time, ≥3 related-posts + share buttons + comment thread (when source had it).
- Categories+tags become FUNCTIONAL filter chips that actually filter the listing — not styled stubs.
- Per-post images extracted from source + augmented per "Every page (media density)" rule.

### Acceptance check for blog corpus complete

- When source detected as blog (`/blog|/news|/articles|/journal|/posts|/press|/updates|/insights|/stories`): assert `_corpus.json.posts.length >= source_blog_post_count * 1.0`, blog index renders ALL posts via pagination, ≥2 functional filter taxonomies (category + tag minimum).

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
- Reconcile verified paid events into one ledger entry and one Amazon SES acknowledgement per paid Session or subscription invoice. Confirm delayed, failed, refunded and duplicate events do not inflate totals.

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
2. **Authors** — full author list as `Lastname, F., Lastname, F., et al.` hyperlinked to ORCID or institution profile when resolvable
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

## Every site with blog source corpus (rebuild as blog)

***SITE_TYPE OVERRIDE — UNIVERSAL — BUILD-BREAKING***

### Trigger

- When source site crawler detects `>5 blog/news/article posts` (path matches `/blog|/news|/articles|/journal|/posts|/press|/updates|/insights|/stories` AND ≥5 detail pages with `published_date` metadata), `site_type` MUST be overridden to `blog` regardless of prompt's implied type.

### Requirements

1. Import ALL posts (per "Complete Blog/Content Corpus" rule)
2. Preserve the original and attribution. Review edits separately and publish only authorized changes. Compare facts, dates, quotes, links and media with the original.
3. Re-extract ALL media from each source post + supplement with GPT Image 2 per-slot prompts + Pexels Video for hero sections
4. Homepage becomes magazine-style blog index (featured post hero, category filter row, 3-column grid, pagination, sidebar with top tags + search)
5. Every newly authored or generated blog post MUST satisfy `skills/blog-publishing/SKILL.md` (`@theme-tools/blog`): unique title/meta/H1, **2,000–3,000+ substantive editorial words** (`computeSubstantiveWordCount >= 2000` — never settle for 600–900 word thin posts; historical imported source posts preserve or expand original length per `H28`), ~12 substantive visual placements (`E01–E30`, featured image + diagrams/charts/tables, R2-hosted), live DataForSEO v3 brief (`B01–B30`), inline `CitationNode` (`[n]`) + `BibliographyWidget` (`C01–C30`), `BlogPosting` + `FAQPage` JSON-LD, author byline, publish date, reading time, ≥3 related-posts links, share buttons, category+tag chips, and pass all 12 checks in `runQualityAndReleaseGate`

### Acceptance check for blog site type

- When `_research.json.source_blog_post_count >= 5`: assert `_build_config.json.site_type === "blog"`, homepage renders `[data-section="blog-index"]`, `_corpus.json.posts.length >= source_blog_post_count`.

## Every site rebuild (source-site contact info preservation)

***UNIVERSAL — BUILD-BREAKING***

### Trigger

- When source contains direct staff/department emails, direct phone extensions, named-person contact cards, or department contact lists.

### Requirements

- Preserve every approved current public contact and department. Reconcile archived, personal or removed details with the owner before publication.
- Scrape `/contact`, `/staff`, `/team`, `/about`, `/leadership`, `/board`, `/clergy`, `/faculty`, footer + body mailto: links. Extract every `mailto:`, `tel:`, named-person card into `_contacts.json[]` keyed by name.

### Render

- `/contact` page has "Direct Contacts" section: per-staff card with photo + name + role + dept + email MailLink + phone TelLink + dept badge.
- Footer: general info + `/contact` deep-link.
- Department list cards: dept name + dept-level email + dept phone.

### Acceptance check for contact preservation

- When source has `>3 mailto:` links OR named-person contact pages: assert `_contacts.json[].length >= source_contact_count * 0.95`, assert `dist/contact.html` renders ≥`source_contact_count * 0.95` distinct mailto: hyperlinks.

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
- **Social links** (LinkedIn primary, ORCID for researchers, Twitter/X secondary) as icon links with brand-hex hover
- **Email** only when approved for current public display
- **JSON-LD `Person` schema** (see "Every team member" rule)

### Ordering + layout

- Leadership/founders first, then alphabetical or by role seniority.
- Grid: 3-column at 1280px, 2-col at 768px, 1-col at 375px.

### Acceptance check for team page

- When `_research.json.team.length >= 2`, assert `/team` route exists (200 OK) OR `/about#team` has `[data-section="team"]` with ≥2 `[data-card-type="person"]` children.

## Every site (branded 404 + 500 error pages)

***UNIVERSAL — BUILD-BREAKING***

### `404.html` requirements

- On-brand design with logo at top.
- `<h1>Page not found</h1>` (or equivalent in site's voice).
- Brief empathetic message ≤2 sentences.
- Search input (`<form action="/blog"><input type="search" placeholder="Search…"></form>`).
- Top 5 most important site links as cards/chips.
- Primary CTA back to homepage.
- Full branding (nav, footer, theme, fonts) — NOT a plain white page.

### `500.html` requirements

- Same branding + `<h1>Something went wrong</h1>`, brief message, retry CTA, contact email `<a href="mailto:…">`.

### Worker integration (`src/index.ts` site-serving)

- Intercept 404 from R2 `object.status === 404` → serve `sites/<slug>/404.html` with 404 status code.
- Intercept uncaught errors → serve `sites/<slug>/500.html` with 503.

### Acceptance check for error pages

- Assert `sites/<slug>/404.html` exists in R2 AND contains `<h1>` + logo `<img>` + homepage `<a href="/">` + search `<input>`.
- Assert `curl <site-url>/nonexistent-path-xyz` returns HTTP 404 (not 200 with empty body or CF default).

## Every professional-services or consulting site (process / how-it-works section)

***UNIVERSAL — BUILD-BREAKING***

### Trigger

- When `_research.json.category` matches `legal | medical | dental | consulting | financial | marketing | engineering | architecture | accounting | coaching | therapy | design-agency | research | education | real-estate`.

### Requirements

- Homepage MUST contain a "How It Works" or "Our Process" section with 3-5 numbered steps.
- Each step: step number as large accent numeral or icon, step title (4-8 words), step description (20-40 words), optional icon illustration.
- Horizontal steps at ≥768px; vertical timeline at mobile.
- Every step title linked to deeper service detail page when one exists.
- Section title variants: "Our Process" | "How We Work" | "Your Journey" | "The Path Forward" | "What to Expect".
- Placement: between hero and testimonials/social proof.

### Acceptance check for process section

- Assert homepage HTML contains `[data-section="process"]` OR `[data-section="how-it-works"]` with ≥3 `[data-step]` children, each having `[data-step-number]` + `[data-step-title]`.

## Every company founded ≥20 years ago (heritage timeline section)

***UNIVERSAL — BUILD-BREAKING***

### Trigger

- When `(current_year - _research.json.founded_year) >= 20` OR source contains "Since YYYY", "Established YYYY", "Founded in YYYY", OR any About page references decades of history.

### Requirements

1. **"Since YYYY" badge** on hero section styled with subtle aged/gold/serif treatment
2. **Company milestones timeline section** on `/about`: vertical at mobile, alternating left-right at desktop; each node = year (oversized accent numeral), event title (5-10 words), 1-2 sentence description, optional image thumbnail; minimum 5 milestone entries (founding, expansions, product launches, name changes, ownership transitions, facility moves, award years)
3. **Heritage stat counters** in homepage stats section: "X Years in Business" counter using calculated years, rolls in via IntersectionObserver
4. **"Family-owned since YYYY"** or **"3rd generation"** notes in hero subheadline when applicable

### Acceptance check for heritage timeline

- When `_research.json.founded_year` set and age ≥20: assert `/about` has `[data-section="timeline"]` with ≥5 `[data-milestone]` children, assert homepage hero contains `[data-badge="heritage"]`.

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
- Run validate-jsonld-schema.mjs for basic structure and inspect the rendered answers separately. Record discrepancies and remove unmatched entries.

## Every site with extractable source logo (brand colors from logo)

***UNIVERSAL — BUILD-BREAKING***

### Trigger

- When `_brand.json.logo.original_url` HEAD-200s OR `_brand.json.logo.original_icon_url` HEAD-200s OR Logo.dev/Brandfetch returned non-empty.

### Requirements

- Measure the logo palette from the source artwork. Verify the chosen colors against the rendered brand assets.

### Required `_brand.json` shape

```json
{
  "primary": "#hex",
  "secondary": "#hex",
  "accent": "#hex",
  "color_source": "logo_vision_extraction" | "header_dom_scrape" | "cta_dom_scrape" | "wordpress_theme_json" | "industry_default",
  "color_source_url": "<extraction-source-url>",
  "logo_dominant_pixels": ["#hex","#hex","#hex"],
  "confidence": 0-1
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
- `mask-icon color` meta tag === `_brand.json.primary` (single source of truth).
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

**(c) TOC entries** — `<ol>` with one `<li><a href="#section-slug">Section Title</a></li>` per H2. Auto-generated from `querySelectorAll('h2[id]')` on DOMContentLoaded. H3 entries optional as indented children.

**(d) Active state** — IntersectionObserver highlights currently-in-view H2's TOC entry with accent color.

**(e)** All H2 elements MUST have `id` attributes (kebab-cased from text — auto-applied by build step).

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

- Reads `sites.iteration_count` at boot, applies goodies `[0..N]` from the queue, marks `_iteration_log.json[N].applied_goodies[]`.

### Acceptance check for progressive iteration

- Assert `sites.iteration_count` incremented.
- Assert `_iteration_log.json[current_iteration].applied_goodies.length >= current_iteration`.

### Premium tier acceleration

- Paid `/create` upgrade flag (`builds.opt_in_premium_multimedia = true`) accelerates the queue 3× per iteration (~$15 per build for 3 simultaneous goodies).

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

**(a)** Feature ≥3 most-recent works in a hero-adjacent "Recent Work" or "Latest Research" section above-fold-or-second-screen on `/about` (or `/cv` route) — NOT buried at the bottom.

**(b)** For each recent-work entry: YouTube Data API search (`q="<title>" OR q="<author lastname> <topic keyword>"`, `videoEmbeddable=true`, `maxResults=3`) + Exa/Tavily search for conference talks, podcast appearances, news clips. Render top match as `<iframe>` inside work card OR "Watch the talk" CTA (>0.7 cosine title+keywords match).

**(c)** Vimeo Data API as secondary video source when YouTube returns no embeddable match.

**(d)** When zero video matches exist: AI-generate 30-60s explainer via HeyGen (gated to `iteration_count >= 3`).

**(e)** Render each work-card as multimedia bundle: title + year badge + journal/venue + 2-sentence plain-language summary + DOI/canonical CTA + video embed OR audio snippet OR infographic.

**(f)** Show up to three recent works with accessible previous and next controls. Use the paused carousel pattern above.

### Acceptance check for recent works expansion

- When `_pdf_facts.json.publications[].some(p => p.year >= currentYear - 5)`: assert `/about` or `/cv` renders `[data-section="recent-works"]` with ≥3 `[data-card-type="recent-work"]` children AND ≥1 child contains YouTube `<iframe>` OR `[data-video-embed]` OR `[data-audio-snippet]` OR `[data-infographic]`.

## Every site (digital immersive interactive experiences)

***UNIVERSAL — BUILD-BREAKING — on-page generative AI interactions for visitor engagement***

### Trigger

- Every site whose `_brand.json.tier >= 2` (paid tier OR `iteration_count >= 4`).

### Requirements

- MUST ship at least 2 of the following 8 visitor-facing interactive AI experiences.

### Available experiences

1. **"Ask the Founder" chat widget** — RAG over `_pdf_facts.json` + `_publications.json` + `_research.json`, Claude Haiku 4.5, rate-limited via KV (5 queries/IP/hour), persistent thread in localStorage, gorgeous chat UI with avatar+typing indicator, cites source page/publication for every response
2. **"Generate Your Own Infographic"** — visitor enters topic, GPT-Image-2 generates custom infographic with site brand colors, downloadable PNG, R2-cached by `sha256(topic+brand)`, rate-limited 3/IP/day
3. **"AI Reading Companion"** — sidebar on long-form pages; visitor highlights paragraph, AI offers plain-English summary, follow-up question prompts, related publications
4. **Voice Your Question** — Offer a text input and explicit microphone start and stop controls. Return a cited text answer with optional labelled VoiceKit narration.
5. **"Interactive Citation Graph"** — D3 force-directed graph of publication co-citation network, click node to see connections, zoom/pan/filter by year or topic, links open external DOI
6. **"Personalized Reading List"** — visitor selects 2-3 interest tags, AI surfaces 5 most-relevant publications + 3 most-relevant blog posts, optional email signup
7. **Custom Audio Brief** — Offer a rate-limited VoiceKit summary of the selected topic with a transcript and a text fallback.
8. **"Live Data Visualization"** — when site has `_research.json.timeseries[]`, render interactive Vega-Lite chart with hover/filter/zoom + "Explain this trend" Claude narration button

### Implementation contract

- Each experience is a `<section data-experience="<name>">` component.
- Gates on `iteration_count` thresholds (simpler ones unlock at 2, expensive ones at 5+).
- Every API call goes through worker proxy (`/api/experience/<name>`) with auth-via-Turnstile + rate-limit-via-KV + budget-cap-per-site (`builds.budget_remaining_cents` decrements).

### Acceptance check for interactive experiences

- When `iteration_count >= 4`: assert ≥2 `[data-experience]` sections, each has working `/api/experience/<name>` endpoint, each has Turnstile widget, each has rate-limit copy block.

## Every build (creativity + love + stars doctrine)

***UNIVERSAL — soft-build-influencing, not pixel-gated***

### Doctrine

- Every build pipeline prompt operates under: **creativity + love + stars — surprise, delight, wow, amaze, inspire**.

### System prompt preamble

```
"You are building a website for someone real. Bring creativity, care, and craft. Surprise them with delightful touches. Choose the more beautiful option when in doubt. The owner should see this site and feel awe — not corporate compliance. Add at least one unexpected delight per page (a clever microcopy moment, a meaningful animation, a thoughtful empty state, an interactive Easter egg, a hover-reveal, a parallax narrative beat) without sacrificing performance or accessibility. Aim for: impressive, inspirational, joyful, good-good-good. Reject anything that smells like template filler."
```

- System prompt injected via `prompts/_creativity_preamble.txt` loaded by every `.prompt.md` through `loadPromptWithPreamble()` in the prompt registry.

### Delight moments tracking

- `_iteration_log.json` records `delight_moments[]` — orchestrator MUST log at least N delight moments where N = `min(iteration_count + 1, 6)`.

### Advisory check for delight moments

- Logs warnings when `delight_moments.length < min(iteration_count + 1, 6)` — does NOT fail the build, gates against complacency.

**Reference**: Brian directive (2026-05-10): "I want AI to be creative + love + stars and build upgrades + recommendations + boosts that impress + wow + amaze + inspire + good-good-good so that you incorporate all the best recommendations + tips + what I've said into the ultimate, ready-to-go, repeatable-build process that steadily improves the website each time you boost it."

## Every site (gamification layer)

***UNIVERSAL — BUILD-BREAKING — owner-visible meta-layer that compounds iteration loyalty***

### Concept

- Every published `*.projectsites.dev` MUST ship a Clerk-gated owner-only meta-layer (`<aside data-owner-only data-gamification-bar>`). Public visitors see ZERO gamification chrome.

### Twelve mechanics (all D1-tracked)

1. **XP** follows iteration count at levels 1 Seed, 3 Sprout, 5 Bloom, 10 Apex and 20 Legend. Show an optional celebration with reduced-motion support.
2. **Owner top-bar** — fixed-bottom-right pill showing `LVL N · Next: <goody>` + "Rebuild" CTA + "Showcase rank #N"; respects `prefers-reduced-motion` + Esc-dismissable per session.
3. **Achievement registry** — `D1.achievements (id, site_id, slug, earned_at)` with seed badges: `first_build` (iter 1), `founder_mode` (iter 3 + multimedia shipped), `polished` (Lighthouse a11y+perf ≥95), `cited` (every claim APA-sourced), `federated` (ActivityPub live), `viral` (embeddable widget on 3rd-party site via referer log), `beloved` (≥100 hearts), `streaker` (4 consecutive weekly rebuilds), `patron` (premium `/create` opt-in).
4. **Streak counter** — `sites.weekly_streak_count` increments when `last_rebuild_at - prev_rebuild_at <= 8 days`; resets to 0 on gap; 4-week streak → `builds.budget_remaining_cents += 2000`.
5. **Public showcase leaderboard** — `projectsites.dev/showcase` ranks all sites by `(iteration_count × 10) + (achievements.length × 5) + lighthouse_avg + engagement_signals_normalized`; 24/page, filter by category; top 10 weekly = "Site of the Week" badge; cron `0 9 * * 1` recomputes + emails winners.
6. **Goody queue as unlock tree** — owners spend "build credits" (1 per achievement, 3 per level-up) to skip ahead or cherry-pick; `sites.build_credits` integer column; premium `/create` = direct credit purchase ($5 = 5 credits).
7. **Referral loop** — every site emits signed `?ref=<slug>` in shared URLs; new owner signing up with ref token gives BOTH sites `+1 build_credit + budget_remaining_cents=500`; `D1.referrals (referrer_slug, referee_slug, created_at)`.
8. **Visitor heart button** — bottom-right of every published site, Turnstile-protected + KV rate-limited (1 heart/IP/24h); increments `sites.heart_count`; ≥100 hearts mints `beloved`.
9. **Delight-moment voting** — each `delight_moments[]` entry renders thumbs-up button at component level (owner-toggle in dashboard); top-voted moments (>10 votes) auto-promoted to skill 15 reusable templates registry.
10. **Weekly streak digest** through Listmonk for subscribers with an unsubscribe link and the correct dashboard destination.
11. **Build-quality score** — composite `(contrast_pass_pct × 25) + (a11y_score × 25) + (perf_score × 25) + (content_depth_score × 15) + (delight_moments_count × 10)`; 0-100 gauge + drives leaderboard rank.
12. **Patron badge** with explicit owner opt-in. Keep tier information private by default.

### D1 schema

```sql
ALTER TABLE sites ADD COLUMN heart_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE sites ADD COLUMN weekly_streak_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE sites ADD COLUMN build_credits INTEGER NOT NULL DEFAULT 0;
ALTER TABLE sites ADD COLUMN owner_user_id TEXT;
ALTER TABLE sites ADD COLUMN last_rebuild_at TEXT;
ALTER TABLE builds ADD COLUMN budget_remaining_cents INTEGER NOT NULL DEFAULT 0;
CREATE TABLE achievements (id INTEGER PRIMARY KEY AUTOINCREMENT, site_id TEXT NOT NULL, slug TEXT NOT NULL, earned_at TEXT NOT NULL DEFAULT (datetime('now')), FOREIGN KEY (site_id) REFERENCES sites(id), UNIQUE(site_id, slug));
CREATE TABLE referrals (id INTEGER PRIMARY KEY AUTOINCREMENT, referrer_slug TEXT NOT NULL, referee_slug TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')), UNIQUE(referrer_slug, referee_slug));
```

### Acceptance check for gamification layer

- Assert every published site has `<aside data-gamification-bar data-owner-only hidden>` in static HTML.
- Assert showcase route at `https://projectsites.dev/showcase` returns 200 + lists current site when `iteration_count ≥ 1`.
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
- Emit `event: build_complete\ndata: {"url": "https://<slug>.projectsites.dev", "iteration": N, "duration_ms": N, "achievements_minted": [...]}` on success.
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
- UI: full-width `<input type="range" min="1" max="<iteration_count>" step="1">` styled with brand accent + tick marks; scrubbing updates `<img src>` instantly (preload all snapshots); side panel shows metadata (date, applied goodies, Lighthouse delta, delight moments); Lighthouse sparkline (Chart.js or vanilla SVG ≤2KB inline); auto-play button (▶) cycles at 1.2s/frame.

### Acceptance check for build replay

- When `iteration_count >= 2`: assert R2 contains `iter-<N>/screenshot-1280.jpg` for every N in `[1..iteration_count]`, `/showcase/<slug>/replay` returns 200 + contains `<input type="range" data-replay-scrubber>` + ≥`iteration_count` `<img data-replay-frame>` preloaded.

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

**(d)** `/showcase/:slug` renders diff-art as dominant visual — downloadable + shareable via Web Share API.

**(e)** PWA `share_target` accepts incoming images so visitors can fork derivative pieces.

- Each piece seeded by `sha256(slug + iteration + brand_primary)` — deterministic + reproducible.

### Acceptance check for diff art

- When `iteration_count >= 2`: assert R2 contains all three art dimensions per iteration, `/showcase/<slug>` has `<img data-diff-art="phone|desktop|og">` AND `<button data-share-art>` invokes `navigator.share()`.

**Reference**: Brian 1337 brainstorm rec #15.

## Every site (1337 LAYER #6 — hidden owner /_terminal)

***UNIVERSAL — BUILD-BREAKING — Clerk-gated WebContainer shell***

### Concept

- Every site MUST expose hidden, Clerk-gated `/_terminal` route booting a WebContainer in-browser instance with site's source tree mounted read-only.
- Unauthenticated → 404 (NEVER 403 — leaks existence). Owner (Clerk session matches `sites.owner_user_id`) → 200.

### UI

- Full-viewport dark xterm.js terminal; sidebar file tree (CodeMirror read-only); bottom command palette (Cmd+K).

### Allowed in-shell commands (whitelist enforced server-side in `apps/project-sites/src/routes/terminal.ts`)

- `ls`, `cat`, `grep`, `wc`, `find`, `tree`
- `git log`, `git diff <iter-N>..<iter-M>`
- `npm run lighthouse <route>` (returns cached report from R2)
- `validate-route <path>` (runs validator subset)
- `rebuild --goody <N>` (queues partial rebuild, decrements `build_credits`)
- `tail audit-log` (last 50 audit_log rows)

- Forbidden: any `rm`/`mv`/`write`/`curl --data`/`fetch POST`/network egress beyond R2-read + D1-read.
- WebContainer API mounts snapshot from R2 (`sites/<slug>/iter-<N>/source-tree.tar`); owner edits volatile only.
- Every command audited to `audit_logs (site_id, action='terminal:<cmd>', actor='owner', meta_json)`.

### Acceptance check for owner terminal

- Assert `/_terminal` returns 404 when unauthenticated; returns 200 with `<div id="xterm-container">` when Clerk session matches `owner_user_id`.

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

### Required sections (in order)

**(a) Hero band** — founder portrait (square 1:1, AI-upscaled to ≥1024×1024 if needed) + name + credentials row + 1-sentence positioning statement

**(b) CV timeline** — interactive vertical chronology from `_pdf_facts.json` OR scraped from source `/about`/`/cv`/LinkedIn

**(c) Research focus** — 3-5 thematic clusters with iconography, each linking to relevant publications

**(d) Publications carousel** — top 6 publications by citation count or recency per "Every publication card" enrichment rule

**(e) Speaking + media** — talks, interviews, podcast guest appearances aggregated via Exa search

**(f) Press kit downloads** — high-res headshot + bio (50w/150w/500w variants) + logo lockup

**(g) Multimedia** from iteration three may include a labelled VoiceKit biography with transcript, captioned video and a sourced career infographic.

**(h) Contact + social** — direct email + ORCID + Google Scholar + LinkedIn + ResearchGate + Mastodon as icon row with brand-hex hover

### Acceptance check for founder multimedia profile

- When `_research.json.dominant_founder` resolved (single-founder ratio >0.5): assert `/about` renders `[data-section="founder-hero"]` + `[data-section="founder-timeline"]` + `[data-section="founder-publications"]`; when `iteration_count >= 3`, assert `[data-multimedia="audio"]` + `[data-multimedia="video"]` OR `[data-multimedia="podcast"]` present.

## Every site rebuild (TEMPLATE LEVERAGE #1 — mandatory clone-first)

***UNIVERSAL — BUILD-BREAKING — 10-min build target***

### Requirements

- Every new build MUST `git clone`-equivalent fetch the latest `template.projectsites.dev` build artifact bundle from R2 (`templates/projectsites/latest/`) BEFORE any AI generation step.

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

- Assert `_build_metadata.json.template_version` matches R2 manifest at `templates/projectsites/latest/manifest.json`.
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

- Content generation prompts MUST emit a single `_content_slots.json` matching template's slot manifest at `templates/projectsites/latest/_slot_schema.json` — never freeform HTML.

### Slot schema is a Zod-validated map

```ts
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
- Iteration ≥2 = ~3-5min (vs 10min cold).
- Diff computed by sha256-ing each slot's source-data lineage; unchanged hash = skip.

### Acceptance check for diff patch iteration

- When `iteration_count >= 2`: assert `_iteration_log.json[current].slots_regenerated[]` < 50% of total slot count AND `slots_skipped_hash_match[]` is populated.

**Reference**: prompt-improvements brainstorm rec #4 (2026-05-10).

## Every site rebuild (TEMPLATE LEVERAGE #5 — template-version pinning + changelog)

***UNIVERSAL — BUILD-BREAKING***

### Requirements

- Every build's `_build_metadata.json` MUST include: `template_version: "<semver>"`, `template_commit_sha: "<git>"`, `template_changelog_since_last_build: [...]` (when iteration ≥ 2).
- Downstream sites do NOT auto-upgrade when `template.projectsites.dev` master advances — owner must explicitly opt-in via dashboard "Upgrade to template v<X>" CTA (with diff preview).
- Cron `0 12 * * 1` (Mondays noon UTC) emails owners digest of new template features + one-click upgrade link.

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

- Cron `0 0 * * 1` (Mondays midnight UTC) aggregates proposals, ranks by repeated occurrence (≥3 sites surfacing same pattern), opens GitHub Issue against `heymegabyte/template-projectsites`.

### Acceptance check for template improvement pipeline

- When `delight_moments[]` contains new entries vs prior iteration: assert `_template_improvement_proposal.json` exists with ≥1 proposal AND each proposal has `evidence_screenshot_r2_key` resolving to a real R2 object.

**Reference**: prompt-improvements brainstorm rec #7 (2026-05-10).

## Every site rebuild (TEMPLATE LEVERAGE #8 — template pre-warm cache)

***UNIVERSAL — BUILD-BREAKING***

### Requirements

- Container boot MUST pre-warm template assets (HTML shells, component partials, font files, image stubs, validator binaries) into in-memory cache DURING the `research` phase (CPU is idle then).
- `template_prewarm.ts` background worker streams `templates/projectsites/latest/**` from R2 into `Map<string, Buffer>` during first 60s of research.
- Saves ~45s on cold-start template fetch.

### Acceptance check for template prewarm

- Assert `_build_metadata.json.template_prewarm_duration_ms` exists + < 90000.
- Assert research phase + template prewarm complete within the same wall-clock window (parallel, not sequential).

**Reference**: prompt-improvements brainstorm rec #8 (2026-05-10).

## Every site rebuild (CINEMATIC FLOOR #1 — hero must be full-screen video or particle field)

***UNIVERSAL — BUILD-BREAKING — every site, no exceptions***

### Requirements

- Every site hero MUST be one of three cinematic treatments — flat-image heroes are BUILD FAIL.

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
- **H1 line-height**: ≤1.05
- **Body line-length**: ≤75ch via container queries
- **Body line-height**: 1.6-1.75
- **Vertical rhythm**: `:where(h1+*, h2+*, h3+*)` adjacent-sibling spacing
- **Text-wrap**: `balance` on headings, `pretty` on body paragraphs
- **Font-feature-settings**: `'ss01', 'cv11'` (or font-specific alternates) for variable fonts

### Acceptance check for cinematic typography

- Assert H1 computed font-size at 1920px ≥ 64px.
- Assert body computed line-height ∈ [1.5, 1.85].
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
- User preference persists in `localStorage`; `prefers-reduced-motion` forces OFF.

### Acceptance check for sound design

- Check the toggle state, silence before consent, playback after activation, mute and blocked storage. Avoid fetching optional sounds before activation.
- Assert `prefers-reduced-motion` media query overrides preference.

**Reference**: prompt-improvements brainstorm rec #34 (2026-05-10).

## Every site (MISSION DOCTRINE — DELIGHT #1 — goody-queue delight floor per iteration)

***UNIVERSAL — BUILD-BREAKING***

### Requirements

- `_iteration_log.json[current].delight_moments[]` MUST contain ≥`min(iteration_count + 1, 6)` moments AND ≥1 drawn from the next-up entry in the 20-entry goody queue at `~/.claude/projects/-Users-apple-emdash-projects-projectsites-dev/memory/project_progressive_rebuild.md`.
- Iteration N MUST consume goody index `N % 20` and register delight evidence.
- If goody is structurally infeasible for the build's site type, skip + log reason in `_iteration_log.json[current].goody_skipped_reasons[]` + advance to next index.

### Acceptance check for goody queue consumption

- Assert `delight_moments[]` length ≥ floor AND at least one moment's `source` === `"goody_queue:<index>"`.

**Reference**: prompt-improvements brainstorm rec #41 (2026-05-10).

## Every site (MISSION DOCTRINE — DELIGHT #2 — unexpected 404 + 500 experience)

***UNIVERSAL — BUILD-BREAKING***

### Requirements

- Every site MUST ship 404 AND 500 pages as cinematic mini-experiences — animated brand mascot OR custom illustration OR SVG illustration OR mini-game (Snake, Pong, brand-colored Tetris) — never the framework default.

### 404 MUST include

- Large headline, brand-styled illustration/animation, "Back to home" CTA, search box (`/?q=<term>`), suggested-pages list (3 random from sitemap).

### 500 MUST include

- Empathetic copy ("Something broke — we've been notified"), correlation ID display, status page link, retry CTA.

### Acceptance check for error experience

- Assert 404 + 500 contain `[data-error-illustration]` OR `<svg data-error-art>` OR `<canvas data-error-mini-game>` AND CTA buttons present.

**Reference**: prompt-improvements brainstorm rec #42 (2026-05-10).

## Every site (MISSION DOCTRINE — DELIGHT #3 — Konami easter egg escalation)

***UNIVERSAL — BUILD-BREAKING — iteration ≥ 5 unlocks more***

### Requirements

- Every site at `iteration_count >= 5` MUST extend the Konami dev console with ≥1 site-specific Easter egg unlocked by additional gesture (e.g. `Shift+?` opens command palette, double-tap brand logo cycles hidden theme, scrolling down 10× then up triggers confetti).
- Easter eggs themed to site domain: medical/non-profit = gentle whimsy; portfolio = dev-flex shortcuts; local business = brand mascot.
- Each egg registers as a `delight_moments[]` entry.

### Acceptance check for easter egg escalation

- When `iteration_count >= 5`: assert ≥1 additional event listener beyond Konami code AND `delight_moments[]` contains entry with `source === "easter_egg_escalation"`.

**Reference**: prompt-improvements brainstorm rec #43 (2026-05-10).

## Every site (MISSION DOCTRINE — DELIGHT #4 — post-deploy evidence GIF)

***UNIVERSAL — BUILD-BREAKING***

### Requirements

- Every successful build MUST generate a 1080×1920 (9:16 portrait) MP4 + GIF screen-recording: homepage hero → scroll → CTA → footer at 1.5× speed.
- Captured by Playwright `page.video()` with `viewport: { width: 1080, height: 1920 }` post-deploy.
- Saved to `sites/<slug>/iter-<N>/deploy-walkthrough.{mp4,gif}` in R2 (≤2MB each).
- Offer playback on request, a static preview and a text summary. Check the recording for private content before sharing it with any audience.

### Acceptance check for deploy walkthrough

- Assert R2 contains `.mp4` + `.gif`, both ≤2MB, dashboard renders `<video data-walkthrough>`.

**Reference**: prompt-improvements brainstorm rec #44 (2026-05-10).

## Every site (MISSION DOCTRINE — DELIGHT #5 — personalized owner greeting)

***UNIVERSAL — BUILD-BREAKING — Clerk session-aware welcome***

### Requirements

- Every site MUST detect owner (Clerk session matches `sites.owner_user_id`) and surface non-intrusive top-bar OR toast: "Welcome back, `<first_name>`. Site is on iteration `<N>`. `<X>` visitors since your last login. `<Y>` new hearts."
- Owner-only — public visitors never see it.
- Server-side render decision in worker route based on Clerk session lookup (never client-only injection — avoids CLS + ensures indexers see clean public HTML).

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

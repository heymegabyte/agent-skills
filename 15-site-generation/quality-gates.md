---
name: "quality-gates"
description: "Verify generated sites through real journeys, visual review, source preservation, accessibility, performance, SEO and production checks."
updated: "2026-12-12"
---

# Quality gates

Start with the production React 19 and Vite build. Map its routes, localized variants, features, expected states and release identifier to test evidence. Use shared `@theme.tools/ui` components and `@theme.tools/testing` checks where available. A missing required check is unverified. A score alone never authorizes publishing.

## Visual inspection

### Rendered evidence

- Start at the homepage and exercise real journeys in a configured browser. Save [viewport and full-page screenshots](https://playwright.dev/docs/screenshots) at 375, 390, 768, 1024, 1280 and 1920 CSS pixels. Include direct deep links and changed routes.
- Wait for the expected content, fonts and image decoding. Capture navigation, focus, loading, empty, validation, error and success states. Use a trace or video for motion. HTML excerpts cannot demonstrate layout, contrast or animation.
- Review color, typography, spacing, motion, media, responsive behavior, brand and visual finish. Tie each issue to a screenshot, viewport, selector or region, reproduction steps and expected result.

### Model selection and cost

- Confirm actual image-input and text-output support, quotas and current pricing in the approved [Workers AI catalog](https://developers.cloudflare.com/workers-ai/models/) or [configured vision provider](https://platform.openai.com/docs/guides/images-vision). Use only authorized data and endpoints.
- Use inexpensive draft passes when sufficient. Reserve detailed review for ambiguous findings and final changed routes. Record model, input resolution and rubric. A model unavailable for a required review leaves an explicit gap.
- Use synthetic data and mask sensitive regions before capture. Keep screenshots, reports and audit logs within approved storage and retention boundaries.

### Local loop and deployed review

- Compare like-for-like renders before and after each edit. Fix the underlying shared component when applicable. Keep a short polish log with decisions and rejected regressions.
- Repeat on the production release, including the homepage and changed journeys. Record release ID, browser, viewport, date and evidence location. Confirm the live deployment matches the tested artifact.

## Ten quality dimensions

Score each applicable dimension from 0 to 1 with linked evidence. Keep the house minimum of 0.85 per dimension, a mean above 0.90 and independent visual review ≥9/10. Document scope exclusions. Missing evidence, failed journeys and other hard gates block sign-off regardless of the mean.

| Dimension | Evidence |
| --- | --- |
| Visual design | Balanced hierarchy, deliberate whitespace and readable states |
| Content | Accurate sourced copy, useful labels and real assets |
| Completeness | Route, content, interaction and migration inventories reconciled |
| Responsiveness | Six widths, zoom, reflow, touch and keyboard |
| Accessibility | WCAG 2.2 AA automated and manual review |
| Search | Crawlable content, metadata, correct URLs and applicable schema |
| Performance | Production transfer budgets, interaction traces and field metrics |
| Brand | Verified marks, colors, names, contact data and tone |
| Media | Relevant, licensed, correctly sized assets with alternatives |
| Text contrast | Measured normal, large and image-backed text across states |

## Universal build validators

The following registry maps historical validator names to example failure codes. Verify actual output against each consumer before automating triage. Some are proposed or downstream checks. The executable subset is listed under Automated build gates. Map each applicable requirement to an actual test or manual reproduction. Confirm reports contain real checks and fail a known-bad fixture before promoting a reporting rule to a release gate.

| Validator | Source rule | Failure code |
|-----------|-------------|--------------|
| `validate-color-from-logo.mjs` | skill 09 color-extraction-second-pass | `color.hue_distance_from_logo` |
| `validate-logo-singularity.mjs` | skill 09 logo-singularity | `logo.multiple_in_container` |
| `validate-legal-page-consistency.mjs` | skill 09 LegalLayout-consistency | `legal.layout_inconsistent` |
| `validate-image-prompts.mjs` | skill 12 per-slot-prompts | `image.prompt_generic` |
| `validate-hero-media.mjs` | skill 12 hero-media-preference-order | `hero.no_media` |
| `validate-publication-imagery.mjs` | skill 12 publication-imagery | `publication.image_irrelevant` |
| `validate-lightbox-grouping.mjs` | skill 12 + always.md lightbox-grouping | `lightbox.group_split` / `lightbox.caption_missing` |
| `validate-social-brand-hex.mjs` | skill 12 social-brand-hex-map | `social.hover_color_wrong` |
| `validate-cursor.mjs` | always.md click-ripple-only (ring forbidden) | `cursor.ring_present` / `cursor.native_hidden` / `cursor.ripple_missing` |
| `validate-image-hover.mjs` | always.md image-hover-no-layout-shift | `image.hover_layout_shift` |
| `validate-google-maps-widget.mjs` | always.md google-maps-widget | `map.embed_missing` / `map.geo_mismatch` |
| `validate-links.mjs` | always.md zero-broken-links + zero-broken-images | `link.dead_blog_slug` / `link.unknown_route` / `asset.missing` |
| `validate-blog-filters.mjs` | always.md blog-listing-functional-filters (nyfoldingbox 2026-05-02) | `blog.filter_inert` / `blog.url_no_sync` / `blog.search_inert` / `blog.deep_link_ignored` / `blog.empty_state_missing` |
| `validate-html-entities.mjs` | always.md no-html-entities-in-jsx (njsk.org 2026-05-02) | `entity.literal_in_jsx` / `entity.double_encoded_output` |
| `validate-underline-hover.mjs` | always.md universal-underline-hover (njsk.org 2026-05-02) | `underline.double_render` / `underline.layer_components` / `underline.color_overrides_parent` |
| `validate-no-empty-slots.mjs` | skill 15 media-acquisition Media-Slot-Manifest + Fail-CLOSED auto-regenerate | `slot.unfilled` / `slot.below_relevance_floor` / `slot.fallback_gradient_used` |
| `validate-dalle-slot-fill.mjs` | skill 15 media-acquisition approved slot-fill + per-slot prompt mandatory fields | `dalle.prompt_generic` / `dalle.missing_negative_prompt` / `dalle.missing_palette_token` / `dalle.missing_subject_specificity` |
| `validate-media-slot-manifest.mjs` | skill 15 media-acquisition Media-Slot-Manifest | `manifest.missing` / `manifest.route_uncovered` / `manifest.slot_record_incomplete` |
| `validate-podcast-on-about.mjs` | skill 12 notebooklm-pipeline + always.md "Every site (NotebookLM artifacts)" | `podcast.missing` / `podcast.no_jsonld` / `podcast.no_transcript` / `podcast.audio_404` |
| `validate-infographic-on-about.mjs` | skill 12 notebooklm-pipeline | `infographic.missing` / `infographic.fewer_than_three` / `infographic.caption_missing` |
| `validate-explainer-video-btf.mjs` | skill 12 notebooklm-pipeline + always.md "Every site (NotebookLM artifacts)" | `video.missing` / `video.not_btf` / `video.no_jsonld` / `video.no_chapters` / `video.stream_uid_invalid` |
| `validate-podcast-rss.mjs` | skill 12 notebooklm-pipeline | `rss.missing` / `rss.invalid_xml` / `rss.no_episodes` / `rss.missing_itunes_ns` / `rss.enclosure_404` |
| `validate-logo-transparent-variant.mjs` | always.md "Every nav/header/footer logo render" | `logo.solid_bg_on_white_nav` / `logo.transparent_variant_missing` |
| `validate-donation-stripe-first.mjs` | always.md "Every donation/give CTA" | `donate.no_stripe` / `donate.frequency_unclear` / `donate.preset_amounts_missing` / `donate.uses_paypal_primary` |
| `validate-no-cdn-hotlinks.mjs` | always.md "Every migrated source-site asset" | `asset.cdn_hotlink` / `asset.source_cdn_referenced` |
| `validate-pointer-cursor-honesty.mjs` | always.md "Every clickable element" | `cursor.pointer_on_non_clickable` / `cursor.missing_on_clickable` |
| `validate-modal-scroll-preservation.mjs` | always.md "Every lightbox close" — `body { position: fixed; top: -<scrollY>px }` | `modal.scroll_lost_on_close` / `modal.scroll_lost_on_open` |
| `validate-card-hover-no-flicker.mjs` | always.md "Every card hover" | `card.white_flash_on_hover` / `card.background_transition_misuse` |
| `validate-expandable-card-no-crop.mjs` | always.md "Every expandable card" — grow to fit content, never `overflow: hidden` clipping | `card.content_cropped` / `card.overflow_hidden_post_expand` |
| `validate-search-input-width.mjs` | always.md "Every search input" — aim for 50ch where space permits on desktop, `width: 100%` mobile | `search.input_too_narrow` / `search.placeholder_truncated` |
| `validate-full-bleed-sections.mjs` | always.md "Every full-width visual section" — full-width grid with no page overflow | `section.constrained_when_full_bleed_intended` / `section.no_breakout_pattern` |
| `validate-x-not-twitter.mjs` | always.md "Every X reference" — MUST be "X" (NEVER "Twitter") AND latest official X icon | `social.twitter_label` / `social.twitter_bird_icon` |
| `validate-blog-featured-images.mjs` | always.md "Every blog/article post" — every post MUST have a featured image | `blog.featured_image_missing` / `blog.placeholder_used` |
| `validate-comparison-table-fullbleed.mjs` | always.md "Every comparison table / data grid" — full-bleed with sticky first column on mobile | `table.constrained_layout` / `table.no_sticky_first_column_mobile` |
| `validate-contact-preservation.mjs` | always.md "Every site rebuild SOURCE-SITE CONTACT INFO PRESERVATION" | `contact.email_missing` / `contact.phone_missing` / `contact.address_missing` / `contact.social_handle_missing` / `contact.hours_missing` / `contact.dept_contact_missing` |
| `validate-page-set-completeness.mjs` (***strict, post-deploy***) | rules/source-site-enhancement.md HARD_GATE_PAGE_COUNT + 15/page-set-expansion.md per-org-type floor | `routes.missing_standard` / `routes.missing_jewel` / `routes.missing_locale_mirror` / `routes.below_floor_for_org_type` |
| `validate-locale-mirror.mjs` (***strict, post-deploy***) | rules/i18n-by-demographics.md `/{locale}/*` mandate + hreflang_audit phase 6 | `locale.partial_mirror` / `locale.hreflang_missing` / `locale.x_default_missing` / `locale.html_lang_wrong` / `locale.rtl_dir_missing` |
| `validate-jewel-content-authority.mjs` (***strict, post-deploy***) | 15/page-set-expansion.md "Content Authority per Page" + Jewel Content Authoring Playbook + rules/citations.md APA-mandate | `jewel.word_count_below_300` / `jewel.no_citation` / `jewel.no_outbound_source` / `jewel.schema_mismatch` / `jewel.placeholder_content` |
| `validate-cruft-301.mjs` (***strict, post-deploy***) | rules/source-site-enhancement.md CRUFT_PATTERNS + SQUARESPACE_DEDUPE + IA-normalizer 301-emit mandate | `cruft.url_serving_200` / `cruft.redirect_missing` / `cruft.redirect_target_404` / `cruft.squarespace_dupe_kept` |

### Detailed validator notes

#### Route inventory

- `validate-page-set-completeness.mjs` reads `_url_inventory.json`, `_research.json`, `_locales.json` and `_org_type.json`. Confirm inputs are complete before using the result. Check `_route_inventory_gap.json` and the process exit code.
- Its numeric floor is (retained count + standard floor + additional floor) × locale count, including English. Standard and additional floors are nonprofit 14+10, SaaS 10+8, local 12+8, portfolio 5+6, church 10+6, government 12+5, education 12+6, healthcare 12+6 and legal 10+6.
- Placeholder counts cannot verify specific pages. Also compare a deduplicated set of concrete expected paths against the sitemap, actual HTTP status, canonical and visible content for every locale. Report overlaps or incorrect classifications. Never manufacture pages to satisfy a count.

#### Locale mirrors

- Maintain complete translations for the required locale set. Compare equivalent pages, language codes, text direction, switcher destinations and canonical URLs.
- Check reciprocal, absolute [hreflang references](https://developers.google.com/search/docs/specialty/international/localized-versions), including the page itself. Point the house `x-default` fallback at the corresponding default page or language selector.

#### Content authority

- Check the required organization-specific pages from `page-set-expansion.md`. For substantive editorial pages apply the house 300-word floor, verified citations, primary sources, authorship and a real user outcome.
- For forms, status views and utility routes verify completion and accuracy directly. Remove placeholders. Use only accurate structured data matching visible information. Do not pad text or schema to imply authority.

#### Redirects and retirement

- Review duplicates, legacy hostnames, generated IDs and draft-like paths manually against the source inventory. A filename pattern alone cannot establish that a page should disappear.
- Map each permanent move to the closest equivalent live page with [301 or 308](https://developers.google.com/search/docs/crawling-indexing/301-redirects). Reserve temporary statuses for temporary moves. Record approved removals and verify a genuine 404 or 410 when there is no replacement.
- Cloudflare [static redirects](https://developers.cloudflare.com/workers/static-assets/redirects/) use source, destination, status in that order. Implement Worker-handled redirects in the router. Check the old host as well as the new host.

## Final visual review

Inspect the homepage, high-traffic routes, changed templates and critical states. Prioritize user impact, compare the revised screenshots with the baseline and document each accepted or rejected suggestion. Escalate unresolved blockers after a bounded review round.

## Criticism registry

Treat these historical incidents as regression cases. The current acceptance checks below govern retests.

### 2026-05-02 · Lone Mountain Global

- Verify extracted logo colors, singular logo treatment and shared legal layout. Confirm the logo is visible on every background.
- Use relevant licensed publication assets and hero media. Group related gallery images, provide captions and check brand-appropriate social controls.
- Verify real contact locations, usable directions and applicable map embeds. Complete final visual review and record per-slot image intent.

### 2026-05-02 · NJSk light rebuild

- Prefer suitable authorized original media. Review each image against page intent and subject. Replace off-topic assets, detect missing files and retain useful source material.
- Show sourced impact metrics when available. Keep them readable without animation. Verify hover, keyboard focus, reveal fallbacks and diagonal travel into menus.
- Reconcile all migrated posts and old URLs individually. Verify filtering against expected matching records, including deep links, empty results and clearing the selection.

### 2026-05-02 · Cross-site review

- Check transparent logo variants, verified donation options, primary payment provider, featured images and licensed self-hosted media.
- Retain honest cursors, scroll and focus after modal dismissal, stable card backgrounds and unclipped expanded content.
- Verify usable search width, full-width sections, current social marks, scrollable comparison tables and every published department contact.

## Search, content and identity

- **Titles and descriptions.** Write unique, concise metadata reflecting each route. The local validator enforces 50–60 characters for titles and 120–156 for descriptions. Google documents no fixed [title](https://developers.google.com/search/docs/appearance/title-link) or [description](https://developers.google.com/search/docs/appearance/snippet) length. Resolve conflicts through the project policy.
- **Initial HTML.** Verify a descriptive primary heading, meaningful first content and route-specific metadata in SSR or prerendered output. Check the rendered result after hydration. Script ordering alone cannot establish crawlability.
- **Discovery.** Use descriptive internal links, useful headings and natural copy. Avoid keyword quotas and repetitive [doorway pages](https://developers.google.com/search/docs/essentials/spam-policies). Link each genuine service-area page to localized details and the next action.
- **Canonical URLs.** Check [canonical signals](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) against the final public domain, internal links and sitemap. Keep previews out of search. Check robots rules and indexing directives for intended access.
- **Sitemap.** Include indexable canonical URLs. Derive [lastmod](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) from the latest significant content change. Omit uncertain timestamps instead of refreshing unchanged entries on every build.
- **Structured data.** Parse every JSON-LD block and inspect entities and relationships. Require accurate markup on public pages, including breadcrumbs, articles, products or genuine visible FAQs only as applicable. A single graph can cover multiple entities. Follow [Google's guidelines](https://developers.google.com/search/docs/appearance/structured-data/sd-policies) and test eligible types with Rich Results Test.
- **Local identity.** Compare the verified name, address, phone, hours, departments, contact links and map with the source and [LocalBusiness data](https://developers.google.com/search/docs/appearance/structured-data/local-business). Respect hidden service addresses. Verify menu URLs, coordinates, prices and area served where relevant.
- **Citations.** Follow `rules/citations.md`. Match factual claims to authoritative sources, check dates, denominators and scope, and resolve inline references against the citation inventory. Review unsourced superlatives manually. Regex matches are leads for review.
- **Editorial quality.** Verify authors, dates, rights, grammar, publication deep links and source summaries. Replace stale placeholders and invented testimonials. Check privacy, terms, form disclosures, attribution and current footer details.

## Accessibility and design

- Apply `07-quality-and-verification/accessibility-gate.md` to complete processes. Check language, heading order, skip navigation, visible labels, status messages, keyboard operation, screen reader output, modal containment and focus return.
- Measure contrast across states and image overlays. Use ≥4.5:1 for normal text and ≥3:1 for large text and essential UI cues. Include forced colors. Check [reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) at 320 CSS pixels and text resize at 200%.
- Use descriptive alternatives for informative images, empty alt on decorative images and action names for image controls. Review [image purpose](https://www.w3.org/WAI/tutorials/images/) in context. Provide captions and transcripts where applicable.
- Verify the intended typography, palette, wrapping, spacing, card alignment and actions on each viewport. Declare only supported [color schemes](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/color-scheme). Test theme changes and sticky overlays.
- Keep the native pointer visible and decorations aligned. Verify link recognition, keyboard focus and interactive states without relying on hover alone. Test expanded text and touch targets. Aim for 44 × 44 CSS pixels on primary controls.
- Honor [reduced motion](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html), including scroll reveals, cursor effects, counters and transitions. Apply the 0.333 s house duration only when motion is appropriate. Test static content with disabled scripts and unsupported APIs.
- For a gallery, group related content and exclude institutional logos. Test actual [dialog behavior](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/), captions, previous and next buttons, arrow keys, swipe alternatives, counter, Escape, focus and preserved scroll position.
- Check [print output](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Media_queries/Printing) for readable colors, useful links, intact tables and essential contact details. Hide transient controls.

## Performance, media and assets

- Apply `08-deploy-and-runtime-verification/critical-css.md`. Inspect cold and warm loads, hydration, request waterfalls and actual interaction traces. At the 75th percentile per device group target [LCP ≤2.5 s, CLS ≤0.1 and INP ≤200 ms](https://web.dev/articles/vitals). Report insufficient field data explicitly.
- House budgets per initial route are HTML under 100 KB, one JS chunk under 250 KB gzip and total JS under 500 KB gzip. Report compressed transfer and decoded size separately. Use [Vite splitting](https://vite.dev/guide/features#css-code-splitting) for deferred features and measure lazy journeys for waterfalls.
- Preconnect only to necessary approved origins. Preload only measured critical resources. Avoid duplicate font downloads, delayed discovery of the LCP image and layout shifts from missing dimensions.
- Use [responsive images](https://web.dev/articles/serve-responsive-images) with correct sizes and available source widths. Prefer AVIF and WebP for photos with a compatible fallback. Preserve transparency, SVG logos and required PNG icons. Check actual selected candidates, decode success and dimensions after scrolling.
- Keep initial image transfers within 500 KB and individual images within 200 KB under house policy. Count transferred candidates separately from the variant inventory. Encode against real quality and size results. Avoid stretching small originals.
- Resolve asset references from markup, CSS, responsive candidates, route chunks and the manifest. Verify content types, decoded data and final statuses. A successful HTML shell returned for a missing image fails this check.
- Check [Open Graph](https://ogp.me/) title, description, URL and absolute branded 1200 × 630 card with alt text, dimensions and matching type. House budget ≤100 KB. Verify the large social preview. Check both the expected `/og.png` and validator's `/og-image.png` where required.
- Verify all favicon sizes and a 180 × 180 root Apple touch icon with the correct head link. Confirm marks remain legible on light and dark surfaces. Check institutional affiliations and asset permissions.

## Product and platform checks

- **Components.** Verify applicable shared hero, cards, testimonials, map, phone action, contact footer, trust marks, gallery, comparison slider, quick actions, emergency banner, booking, local schema and responsive media. Exercise the real behavior, including filters, sorting, forms and empty states.
- **Analytics.** Apply the approved [consent defaults before tags](https://developers.google.com/tag-platform/security/guides/consent). Exercise acceptance, rejection and withdrawal. Check storage and actual requests for each state. [PostHog persistence settings](https://posthog.com/docs/libraries/js/config) alone do not establish compliance.
- **Conversion.** Check working mobile and desktop telephone links and directions. Under authorized tracking, assert zero conversions on page load, then one mapped event per intended action. Verify `phone_click`, `direction_click` and confirmed `form_submit` independently. Failed forms must never report success.
- **PWA.** Check the [manifest and install experience](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable), icons, screenshots, shortcuts, launch URL and scope. Follow `08-deploy-and-runtime-verification/service-worker.md` for registration, offline fallback, update, recovery and private-data isolation. Verify analytics outages do not block the journey.
- **Browsers.** Run Chromium, Firefox and WebKit projects across all six widths. [Playwright WebKit](https://playwright.dev/docs/browsers) provides engine coverage. Validate Safari and real mobile devices separately for supported capabilities, installation and interactions.
- **External links.** Resolve authorized destinations through a bounded redirect chain. Check the final content. Retry a rejected HEAD using a permitted GET. Record access restrictions and intermittent failures separately. Never mark an unresolved destination as verified.

## Domain-specific checks

- Restaurants and salons need verified services, prices, hours, menus, appropriate photos and usable booking or ordering when offered.
- For medical and legal sites, confirm approved credentials, service scope, emergency guidance, privacy controls and authorization for testimonials. Route regulated claims and workflows through the applicable specialist review.
- For nonprofits, verify status, impact figures, volunteer signup and donation entry points. Check amount presets, custom values, visible one-time and recurring choices and explicit frequency confirmation. Exercise success, cancellation and duplicate submission with [Stripe test data](https://docs.stripe.com/testing) or the approved sandbox.
- For SaaS, verify plans, real trial terms, integrations, API documentation and status links. Publish compliance claims only with current evidence.

## Generalizing findings

Record the originating symptom, affected users, reproducible failure, scope and evidence. Extend an existing test when it captures the same failure. Check applicability across templates before making a rule universal. For example, compare actual filter results with matching post IDs. A count may legitimately stay unchanged.

## Automated build gates

From the consuming application root, after building to `dist/`, run the installed checks. For other layouts point each command at its documented input. Include the project’s own journey suite.

```bash
set -euo pipefail
checks="${AGENT_SKILLS_ROOT:-$HOME/.agentskills}/15-site-generation"
if [[ -z "${AGENT_SKILLS_ROOT:-}" && -f "$HOME/.agents/skills/site-generation/validate-route-metadata.mjs" ]]; then
  checks="$HOME/.agents/skills/site-generation"
fi
node "$checks/validate-assets.mjs" dist
node "$checks/validate-internal-links.mjs" dist
node "$checks/validate-route-metadata.mjs" dist
node "$checks/validate-jsonld-schema.mjs" dist
node "$checks/validate-citations.mjs" .
node "$checks/validate-favicon-set.mjs" .
node "$checks/validate-pwa-kit.mjs" .
```

- Inspect each check’s scope and output. Asset validation includes a fixed root inventory. Only root `offline.html` with explicit [robots noindex](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag) in its head is exempt from route metadata and schema checks. Keep the PWA checks enabled. Investigate discrepancies and record coverage. Never add false markup to satisfy a checker.
- On rebuilds run `validate-page-set-completeness.mjs --dir .` with the audited inventory. Repeat with `--deployed-url` and the verified public origin. Check every route separately.
- Record release, arguments, artifact hashes, route count, assertions, failures and skips. A tool that exits successfully with no evaluated inputs cannot establish coverage.

## Lighthouse CI

Run [Lighthouse CI](https://github.com/GoogleChrome/lighthouse-ci/blob/main/docs/configuration.md) locally or on the approved runner, independent of GitHub Actions. Start the production preview first. This `.lighthouserc.json` uses the default mobile profile. Supply the actual route inventory and repeat with `ci.collect.settings.preset` set to `desktop` in a second configuration.

```json
{
  "ci": {
    "collect": {
      "url": ["http://localhost:4173/"],
      "numberOfRuns": 3
    },
    "assert": {
      "assertions": {
        "categories:performance": ["error", { "minScore": 0.90, "aggregationMethod": "median" }],
        "categories:accessibility": ["error", { "minScore": 0.95, "aggregationMethod": "median" }],
        "categories:best-practices": ["error", { "minScore": 0.95, "aggregationMethod": "median" }],
        "categories:seo": ["error", { "minScore": 0.95, "aggregationMethod": "median" }],
        "largest-contentful-paint": ["error", { "maxNumericValue": 2500, "aggregationMethod": "median" }],
        "cumulative-layout-shift": ["error", { "maxNumericValue": 0.1, "aggregationMethod": "median" }]
      }
    },
    "upload": { "target": "filesystem", "outputDir": "./reports/mobile" }
  }
}
```

Run `pnpm exec lhci autorun --config=.lighthouserc.json`. Change the desktop output directory to `./reports/desktop`. Check [current insights](https://developer.chrome.com/blog/lighthouse-13-0), outliers and missing audits. A navigation-only run cannot establish [interaction latency](https://web.dev/articles/inp) or offline behavior.

## Accessibility with Playwright

Use the six-width example in `07-quality-and-verification/accessibility-gate.md` across the actual route inventory and feature states. Require zero axe violations. Review incomplete findings, keyboard behavior and assistive technology journeys manually. [Automated testing](https://playwright.dev/docs/accessibility-testing) covers a subset of WCAG.

[WCAG 2.2 additions](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/) include two A and four AA criteria for the house floor. The three AAA additions are separate. Follow `07-quality-and-verification/wcag-2-2-2026.md` for exact levels, exceptions and legal scope.

## Source parity for rebuilds

- Start with the complete authorized source inventory, including articles, attachments, publications, images, feeds, metadata and localized routes. Compare stable identifiers, meaningful content and user outcomes. Preserve substantive content unless an approved change explains the difference.
- Compare source and destination on both hostnames. Check first response, final canonical destination, content type and distinguishing content. Test missing pages so a catch-all shell cannot pass.
- Use this [Playwright request](https://playwright.dev/docs/api/class-apirequestcontext) check with absolute URLs for each retained or moved path. Test approved removals separately.

```typescript
// tests/check-route.ts
import { expect, type APIRequestContext } from '@playwright/test';

export async function checkRoute(request: APIRequestContext, source: string, target: string) {
  const first = await request.get(source, { maxRedirects: 0 });
  if (source !== target) {
    expect([301, 308]).toContain(first.status());
    const location = first.headers().location;
    expect(location).toBeTruthy();
    expect(new URL(location, source).href).toBe(target);
  }
  const final = source === target ? first : await request.get(target, { maxRedirects: 0 });
  expect(final.status()).toBe(200);
  expect(final.url()).toBe(target);
}
```

## Visual regression

- Compare stable [Playwright screenshots](https://playwright.dev/docs/test-snapshots) or pixelmatch baselines locally with pinned browser, OS, fonts, viewport and deterministic data.
- Check component stories for interaction states. Use approved visual review services only within data and cost policies.
- On the deployed release review changed routes at all six widths. Inspect transitions, flashes, layout shifts and motion separately. Never accept baselines without reviewing the difference.

## Console and resource errors

Install listeners before navigation. Adapt this smoke test with real readiness signals and journey actions. Check expected negative requests in dedicated tests. Avoid logging private URLs, payloads and raw console messages.

```typescript
// tests/release.spec.ts
import { expect, test } from '@playwright/test';

test('homepage renders cleanly @gate', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push('console error');
  });
  page.on('pageerror', () => errors.push('uncaught exception'));
  page.on('requestfailed', (request) => errors.push('failed ' + request.resourceType()));
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.request().resourceType());
  });
  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
  expect(errors).toEqual([]);
});
```

[HTTP errors and transport failures](https://playwright.dev/docs/api/class-request) produce different events. Capture policy violations separately and inspect the browser trace. An idle network cannot establish readiness or absence of later failures.

## Recommendations loop

Triage findings against user impact and evidence. Fix authorized defects, rerun the affected negative and positive controls, then recheck complete journeys on the same release. Record unresolved issues, missing permissions or incomplete checks. An empty model reply or exhausted iteration budget cannot close a failed gate.

## Reading the static checks

- The asset command checks local build files, responsive image candidates, poster frames, social images and ordinary CSS imports and URLs. It reports external URLs separately. Verify external responses and runtime-generated resources during browser journeys.

- The metadata check reads active head tags and applies the local lengths. The JSON-LD check expects a typed entity in each block. Neither verifies search eligibility.
- The link check resolves each page against its build path, using its canonical origin for absolute links when available. Supply a route manifest as the second argument for application routes.
- Keep the companion `_offline-document.mjs` with these commands. Use browser journeys for hydration, redirects, fragments and rendered accessibility. Check the published origin separately.

### Static text contrast

Run `node "$checks/validate-color-contrast.mjs" dist` for a preliminary check of explicit foreground and background declaration pairs in CSS files.

- Exit 0 means measured pairs meet the minimum. Exit 1 means a low ratio. Exit 2 means no measured pairs or unresolved evidence. Inspect the summary for mixed failures.
- The command measures hex, RGB, black, white and transparent foregrounds on opaque backgrounds. It uses explicit px or pt sizes and local or unambiguous root variables.
- Check computed styles in the rendered page for inheritance, separate utility classes, overlays, images, gradients, OKLCH and dynamic states. Include focus, disabled and hover states in the review.
- Follow [WCAG contrast minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). Record measured ratios and rendered evidence before claiming conformance.

## Image review evidence

Use the approved visual reviewer on the current build. These local commands validate its decisions without uploading images or using ambient API keys. Replace old scoring-cache integrations with the following workflow.

1. From the project root with a populated `dist/`, run `node "$checks/validate-image-relevance.mjs" . --inventory` and `node "$checks/validate-photo-authenticity.mjs" . --inventory`. Keep the outputs outside the public directory.
2. Review the actual files, rendered page and [alternative text](https://www.w3.org/WAI/tutorials/images/decision-tree/). Compare [responsive variants](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/picture) and the browser's selected images. Include CSS backgrounds and dynamic imagery in the browser pass.
3. Write a private `_image_reviews.json` with `version` set to 1 and a `records` array. Merge both inventories by id. Record only real decisions and retain the original evidence privately.
4. Run both commands again without `--inventory`. Exit 1 indicates a failed decision or broken source. Exit 2 means incomplete evidence. A result of “not applicable” has no candidates and does not establish visual quality.

| Record field | Required evidence |
| --- | --- |
| id | Copy the exact inventory identifier. Changes to page HTML, candidate bytes or research inputs invalidate prior decisions. |
| reviewer, reason | Nonempty reviewer reference and a specific explanation for this placement. Keep sensitive details out of reports. |
| score, semantic_match | Relevance needs a number from 0 to 10 and a boolean. Require at least 8 and a true match. |
| source, authentic, approved | For identity pages, provide a source reference, verified authenticity and affirmative publication permission. Both flags must be boolean. |

- The photo check uses the business name in private `_research.json` and covers non-SVG image candidates on team, about, gallery, staff, leadership, people, portfolio and projects routes. Its summary is `_photo_authenticity_report.json`.
- Check creator and rights information against the original asset register. [IPTC metadata](https://www.iptc.org/std/photometadata/specification/IPTC-PhotoMetadata) can support that review. A score or inventory id alone proves neither ownership nor identity.
- The static check requires locally verifiable asset bytes. External and embedded candidates remain incomplete. Use approved local copies where permitted. A signed URL alone cannot establish identical bytes.

## Install and offline resources

- Use the built project directory with Node 24. Keep the companion modules alongside the commands. Prefer site.webmanifest for the full pipeline. The two PWA checks also accept manifest.webmanifest when the primary file is absent.
- Require 192px and 512px ordinary PNG icons, a square maskable PNG, active head links and three distinct screenshots spanning narrow and wide views. These are local build requirements. Verify useful shortcut targets in a browser.
- The commands inspect PNG data up to 16 megapixels and 64 MiB of scanlines, ICO directory entries and the tile reference. Other screenshot formats receive signature checks only. Verify actual image decoding and artwork separately.
- Require a self-contained, unindexed offline.html of at most 30 KiB. Inspect every public route, including nested offline paths. Validate syntax without executing generated worker code.
- Test first install, launch, offline reload, reconnection and upgrade from an older release. Check private-data isolation and exercise the emergency rollback separately. See [service worker lifecycle](https://web.dev/articles/service-worker-lifecycle).

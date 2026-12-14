---
name: "09 build-breaking brand+content rules"
description: "Check rendered brand, contrast, editorial evidence, analytics choices and source fidelity before release."
metadata:
  version: "2.0.0"
  updated: "2026-12-14"
  effort: "high"
  context: "fork"
license: "Rutgers"
compatibility: "Claude Code >=2.0.0, Agent Skills >=1.0.0"
---

# Brand and content release checks

Apply these project gates to the approved scope. Record the route, revision, viewport, theme, state, expected result, measured result and evidence. Explain exclusions. Block on failures or missing applicable proof and retest the repaired build.

Use the [visual inspection loop](../07-quality-and-verification/visual-inspection-loop.md) across six viewports. Check initial HTML and hydrated React views. Verify installed `@theme.tools/ui` and `@theme.tools/blog` exports. Keep reusable checks upstream and site decisions in the consumer.

## Social links and X

- Follow the [social artwork and color guide](../12-media-orchestration/social-brand-hex.md) for all placements. Verify destination ownership, link purpose, keyboard focus, platform terms and contrast on every surface.
- Use “X” and its current approved mark for new profile links. Replace obsolete bird icons. Preserve historical quotes, legacy redirects and metadata such as `twitter:card`. Review rendered names and artwork separately.

## Text contrast

- Measure the final foreground against the actual background, including opacity, gradients and overlays. Use relative luminance and compare the unrounded ratio. Check muted labels, placeholders, captions, errors and interactive states.
- WCAG 2.2 AA requires 4.5:1 for ordinary text and 3:1 for large text, subject to [SC 1.4.3 exceptions](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). Large starts at 18pt regular or 14pt bold.
- Project policy requires 7:1 for text up to and including 14 CSS px, including muted text. WCAG AAA uses 7:1 for ordinary and 4.5:1 for large text. Record any separate APCA target independently.

## Logos and transparent variants

- Require one approved mark per container. Check essential details at 4.5:1 against adjacent surfaces as a project rule. WCAG's logotype exemption leaves link names, focus and controls to check independently.
- Inspect header, footer, menu, splash and overlay variants across supported themes. Sample solid interiors and adjacent backing pixels. Retain the weakest pair and capture. Compare at 16–512px and record the project quality score against 7/10.
- Inspect edge pixels and alpha over contrasting backings. A solid border may be intentional. Obtain an authorized transparent PNG or SVG when needed. Preserve the original and verify edges, counters and any intentional white areas.
- Select the variant by actual container theme. If none works, change the backing or block. Never strip alpha, threshold, redraw or regenerate the mark to fix contrast.

## Hero text

- Place a scrim between media and text. Start with a dark overlay for light text or a light one for dark text. Keep controls above it and preserve pointer access.
- Require at least 4.5:1 for all hero text and 7:1 for text up to 14px. Test each crop, poster, loading state, bright and dark video frame and fallback. Retain the worst case.
- Opacity and text shadows alone cannot prove contrast. Use a verified opaque panel when media can change beyond tested bounds.

## Bios and institutions

Verify role, institution, dates and credentials against authorized evidence. Use a text credential row by default. Require documented permission for institutional marks, preserve their spacing and avoid suggesting sponsorship.

## Calls to action

- Use at most one primary action per decision group. Pair a filled primary with a visually distinct secondary. Measure the foreground on the fill. White on `#00E5FF` fails even 3:1.
- Use links for navigation and buttons for actions. Keep visible words in accessible names. Preserve primary-first reading and focus order when wrapping or stacking on narrow screens.
- Check rendered prominence, keyboard and pointer states, disabled behavior and completion. Test video controls with keyboard and verify focus returns after closing.

## Testimonials

- Confirm the original statement, publication permission, attribution, dates, rating scale and material connections. Display applicable disclosures next to the endorsement. Preserve authorized names and roles.
- Use a blockquote with a source URL in `cite` when public. Put attribution in an adjacent caption. Reserve the `cite` element for a work title. Use only authorized images or initials.
- Withhold personal details when requested. Publish a reduced attribution only with explicit approval and verifiable provenance. Omit unverifiable endorsements, invented dates and unsupported ratings.

## External links

Resolve relative destinations using the page URL. Verify the final destination and purpose. Preserve same-tab navigation by default. When a new tab is justified, include a visible and accessible warning in advance and set `rel="noopener"`. Apply `noreferrer` when referral suppression is intended.

## Structured data

Parse every JSON-LD block, including arrays, type lists and `@graph`. Resolve linked identifiers, compare with visible content and validate each applicable template. Record syntax, entity accuracy and search eligibility separately.

### Business

Use the most specific accurate organization type. Reserve `LocalBusiness` or a subtype for an actual physical business or branch. Verify each public address and location independently. An online service alone gives no evidence of a local branch.

### People

Match named founders, directors and authors to verified `Person` nodes when they are represented entities. Check name, role, affiliation, profile URL and any identity links against authorized public facts. Never infer credentials from heading proximity.

### Articles

Choose `Article`, `BlogPosting`, `NewsArticle` or `ScholarlyArticle` by the work on a detail page. Check the headline, canonical URL, author, publisher, publication and revision dates, image rights and references where supported. Exclude listing-only pages. Record missing editorial evidence without fabricating properties.

## Citations and references

- Map each factual or quantitative claim to a supporting source, date, location and stable ID. Verify the population, units, time period and scope. Remove unsupported claims even on transactional pages.
- Place inline citations near the claim and link them to accessible references. Apply APA 7 where required, including hanging indents, titles and DOI links. Preserve editorial `CitationNode` and `BibliographyWidget` integration when available.
- Verify every reference and return link with keyboard and touch. Keep details available without hover or script. Check duplication, dead links and orphan IDs. Page counts alone cannot establish claim support.

## Analytics choices

- Apply the approved regional policy. As a conservative project default, withhold optional tags, requests and storage until the relevant choice. Advanced consent mode can send cookieless pings. Check network activity as well as storage.
- Offer equally accessible accept, reject and preference controls. Keep optional categories off initially. Provide an enduring settings link, support withdrawal and re-evaluate stale choices after purpose or policy changes.
- Test fresh, refused, granular, accepted, reloaded, withdrawn and unavailable-storage states in isolated browser contexts. Record requests by category. Verify withdrawal stops subsequent optional processing and applies required cleanup.
- Separately verify applicable sale or sharing opt-outs, including [Global Privacy Control](https://oag.ca.gov/privacy/ccpa). Document jurisdictional assumptions for review. A visible banner alone proves no legal conclusion.

## Rebuild fidelity

Capture a dated, authorized source baseline and compare the matching route, locale, theme, browser, viewport and device scale. Keep the following evidence with the release.

### 1. Logo origin

Preserve source URL, approved bytes, digest, transformations and rendered comparisons. A perceptual hash distance above 8 on a fixed 64-bit implementation flags review. Smaller distances cannot prove provenance or pixel identity. Escalate missing originals.

### 2. Typography

Wait for `document.fonts.ready`. Record heading, body and mono families, weights, sizes, tracking, sources and licenses in the brand record. Check actual rendered glyphs and fallback fonts, including self-hosted and variable faces.

### 3. Palette

1. Write six-digit sRGB `primary` and `secondary` and a nonempty `color_source` to `_brand.json`. Preserve verified accent, source URL, confidence and UI variants separately. Compare like roles.
2. For `logo.original_url`, `logo.original_icon_url` or `logo_vision_extraction`, supply an sRGB `_source_logo.png`. Avoid `industry_default` with a logo. Require extraction confidence in [0.7, 1].
3. Run [validate-brand-colors.mjs](../15-site-generation/validate-brand-colors.mjs) with the build directory containing these inputs and `dist/index.html` or `index.html`. Require head theme-color and any mask-icon color to match primary.
4. The logo comparison requires CIEDE2000 ΔE ≤30 to one of the top three alpha-weighted clusters. If supplied, `source_primary` requires ΔE ≤5. Resolve disagreements with the approved kit before release.

### 4. Content

Compare approved main copy per route against `_content_corpus.json`. Record language and tokenization. Review token-set Jaccard similarity below 0.85 (intersection size divided by union size). Handle empty sets explicitly. Check paragraph edits, names, qualifications, numbers and negations independently.

### 5. Routes

Inventory approved sitemap and linked paths in `_routes.json`. Verify actual responses and content. Require an equivalent 200 page or a direct permanent redirect to one. Document approved removals with 404 or 410. Reject loops, soft errors and unrelated homepage redirects.

### 6. Voice

Compare representative passages, vocabulary and audience against approved examples. If permitted, compare embeddings from the same model and preprocessing. Treat cosine similarity below 0.78 as a review signal. Require editorial review even above the threshold. Keep private copy within approved processing boundaries.

### 7. Hero media

Check source rights, subject, quality and suitability before reuse. Preserve provenance through cropping, compression and hosting. Verify responsive sources, posters, alternatives and playback. Document authorization for replacements. A successful HTTP response alone establishes neither rights nor fidelity.

### 8. Token and evidence diff

Emit `_brand_diff.json` with a readable summary per role, source and shipped values, units, evidence links, status and approved exceptions. Include `logo_hash_distance`, `font_match`, `color_delta_e_max` and `token_delta_count`. Cover type, spacing and radius. Explain unavailable measurements and block unresolved discrepancies.

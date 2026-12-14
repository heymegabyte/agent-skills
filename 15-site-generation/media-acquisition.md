---
name: "media-acquisition"
description: "Inventory authorized assets, fill approved gaps, preserve source documents and verify site media before publication."
updated: "2026-12-14"
---

# Media acquisition

Use the [site plan](SKILL.md) and the installed media-orchestration skill. Keep private research, permissions, generation inputs and reviews outside the public build. Publish only approved derivatives and required credits.

## Media slot manifest

- Before dispatch, reconcile the sitemap with the route plan, locales, articles and client-rendered sections. Record every placement in `_media_slots.json`. Plan six homepage images and four per subpage, then reconcile targets with the approved brief. Report gaps without adding filler.
- Assign stable unique slot IDs. Join the route and section to `_assets.json`, `_image_profiles.json` and `_videos.json`. Record each source, permission reference, budget and reviewer. Add one entry per generated slot to `_image_briefs.json`.
- Use templates when available. One owner merges results by slot ID and candidate hash. Reject duplicate IDs, orphaned assets and missing required placements.

### Example planned slot

```json
{
  "slot_id": "home.hero",
  "route": "/",
  "section": "hero",
  "role": "illustration",
  "required": true,
  "aspect": "16:9",
  "min_dims": [1920, 1080],
  "topic_keywords": ["community kitchen", "volunteer"],
  "topic_intent": "Show how volunteers prepare community meals",
  "brand_palette": ["#00E5FF", "#060610"],
  "preferred_motion": "static",
  "source_chain": ["original", "generation", "licensed_stock"],
  "dalle_prompt": "Show how volunteers prepare community meals. Wide 16:9 illustration of a volunteer ladling soup in a community kitchen, subject on the right, soft window light, layered paper texture, #00E5FF and #060610.",
  "negative_prompt": "Avoid lettering, watermarks, logos and anatomical errors.",
  "relevance_floor": 8,
  "filled_by": null,
  "filled_url": null,
  "filled_score": null,
  "regen_attempts": 0
}
```

The nulls indicate a planned slot. Attach the approved permission and budget records before requesting anything. Combine the legacy `dalle_prompt` and exclusions into the provider's supported input. Treat `min_dims` as the delivery target.

## Original media extraction

1. Start with approved uploads and the authorized source site. Walk each planned page and its permitted variants. Record inaccessible pages, missing originals, exclusions and retired placements before sourcing replacements.
2. Inventory header and navigation marks, icons, preloads, social metadata, structured data, image and picture candidates, lazy attributes, SVG references, CSS backgrounds, video posters, audio, tracks, embeds and linked downloads.
3. Resolve relative references against the actual document or stylesheet base. Inspect computed styles and selected sources after interaction. For WordPress, check permitted [media records](https://developer.wordpress.org/rest-api/reference/media/) for higher resolution originals.
4. Exercise galleries, tabs and carousels with [Playwright](https://playwright.dev/docs/api/class-page). Wait for visible content and decoded images. Track group, order, caption, aspect, autoplay and interval. Rebuild approved groups with keyboard controls and a pause button.
5. Preserve the identity of each placement even when files repeat. Inspect small marks and sprites individually. Exclude trackers and unapproved scripts. Reconcile the complete inventory before requesting generation or stock.

## Source selection and rights

- Prefer verified originals. For creative gaps, try authorized GPT Image 2 generation before licensed stock. Where generation is disallowed or unavailable, record why and assess allowed alternatives. A pending request requires reconciliation first.
- For actual people, facilities, products and testimonials, require documented identity and publication permission. Use labeled initials for a missing portrait. Keep illustrative scenes clearly distinct from evidence of real events.
- Search with approved public terms such as service, location and subject. Use [image search](https://developers.google.com/search/docs/appearance/google-images) for discovery. Google's [Custom Search JSON API](https://developers.google.com/custom-search/v1/overview) is closed to new customers and scheduled to end January 1, 2027. Migrate existing integrations.
- Check Pexels, Pixabay, Flickr, Coverr and Mixkit per item and access method. For [Commons](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia), museums, public archives and agency collections, inspect the individual rights statement. Archive availability alone grants no republication permission.
- Record creator, source, license version and URL, attribution text, changes, consent, permitted uses and expiration in the private register. Check commercial use and adaptations. Honor [ShareAlike](https://creativecommons.org/licenses/by-sa/4.0/) when applicable. Publish required credits in context and check them after migration.

### Locations and staff

- Verify interiors, menus, signage and team photos with the owner. Treat social, Yelp and other directory results as leads. Request authorized originals.
- Follow [Places photo](https://developers.google.com/maps/documentation/places/web-service/place-photos) and [display rules](https://developers.google.com/maps/documentation/places/web-service/policies). Request current references when needed, preserve author attribution and store only permitted fields in `_places.json`.
- Check [Street View coverage](https://developers.google.com/maps/documentation/streetview/metadata) before approved display. Respect [storage limits](https://developers.google.com/maps/documentation/streetview/policies). Exclude restricted imagery from R2, design extraction, training and generation inputs. Provide an address link if imagery is unavailable.

## Generation and failure handling

- Write the route and section plus six brief fields. Include the exact page topic and intent, inline hex colors from `_brand.json`, composition and aspect, specific subject and setting, lighting and lens or illustration technique, and exclusions.
- Match the treatment to the task. Try an editorial scene for a service, a layered illustration for a process or a subtle repeating texture for a divider. Review all variants against the same brief.
- Verify [supported inputs](https://developers.openai.com/api/docs/guides/image-generation/), quota and [current pricing](https://developers.openai.com/api/docs/pricing/). Evaluate Ideogram for approved lettering and Recraft for vector work. Check each fallback separately before sharing inputs or spending.
- Parallelize independent discovery within approved limits. Reserve the maximum cost atomically against site and daily budgets across workers. Record estimated, pending and actual charges separately. Never infer permission from credentials. Stop paid work on unknown cost or insufficient funds.
- Count the initial request and every retry across providers. Allow at most five attempts per slot, three attempts for a post cover, or fewer if specified. Apply bounded backoff to transient errors. Reconcile uncertain outcomes before retrying. Stop on policy rejection.
- Inspect candidates in context. Record source, hash, reviewer and rationale. Require a semantic match and at least 8/10 relevance or the higher slot floor. Verify identity separately. Set fill fields only after acceptance.
- Record failures in `_unfillable_slots.json`. Unresolved required slots block release. Remove optional empty components and document the decision. Gradients and patterns can fill approved decorative roles only.

## Document preservation

- Inventory PDFs, office files and archives. Check permissions and personal details before publishing originals, previews or excerpts. Preserve approved links on the corresponding page. Provide accessible text and label file type and size.
- Extract permitted text locally. Check OCR, dates, roles and figures against the actual pages. Record URL, page and verified facts in `_pdf_facts.json`. Resolve conflicting claims before synthesis.
- When useful, present approved CV entries chronologically with verified institution links and keyboard-operable disclosures. Keep the timeline readable without animation. Use [DigitalDocument](https://schema.org/DigitalDocument) only for matching published material.

## R2 self-hosting pipeline

1. Separate licensed downloads from permitted remote embeds and vendor-managed resources. Preserve meaningful query parameters and keep expiring references private. Use the project's authorized importer within request, byte and decoded pixel limits.
2. Verify the final GET status, content type, file signature, decode and dimensions. Reject HTML fallbacks. Derive extensions from validated content. Review sensitive metadata and keep protected masters private.
3. Hash the final derivative bytes with SHA-256. For R2 use `sites/{slug}/assets/{sha256}.{ext}` and verify the Worker maps the public path to that object with correct metadata. For [Vite](https://vite.dev/guide/assets), stage public files before the build or use imported assets.
4. Rewrite approved references in source data, responsive candidates, CSS and route metadata through the mapping. Inspect the output and live requests for unintended dependencies on old CDNs. Keep approved players and services on their supported delivery paths.
5. Revalidate reusable responses with [HTTP validators](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching). Recheck rights, crop, content hash and brief before reuse. Equal length or a stable URL cannot prove identity.
6. Verify final bytes and legacy redirects on the release. Retain originals and rollback mappings until the migration passes. Never expose the private acquisition ledger as object metadata.

## Blog featured images

- For each post evaluate the authorized featured asset, social image and relevant inline artwork. If needed, apply the same creative source chain to the post title, excerpt and subject. Reject broken or unrelated covers.
- [Prepare imports](./_blog-images.mjs) within 16 MiB per download and 128 MiB total. Reuse exact SHA-256 matches. Optional Sharp compares 63 low-frequency DCT bits and reports distances ≤6 in `nearMatches`. Review both candidates before consolidating.
- Publish files before replacing the post list. Verify the article hero, listing thumbnail, `BlogPosting.image` and route preview. Limit explicitly approved cleanup to unchanged, previously referenced `import-<sha256>` files absent from the replacement list.

## Logo discovery

- Preserve approved vector masters. Check uploaded artwork, header, navigation, linked icons, styles and social previews. Confirm any candidate from a directory or historical snapshot with the brand owner.
- Verify type, weight, spacing, motif and colors against source files and licensed fonts. With permission, isolate a graphic using the original layers or crop and inspect the alpha edges. Preserve the original lockup.
- For a requested redesign compare a full mark, wordmark and monogram. Review legibility and record explicit approval before replacing existing artwork.

## Favicon set

- Build `favicon.ico` with 16, 32 and 48px frames. Export `favicon-16x16.png`, `favicon-32x32.png`, `apple-touch-icon.png` (180px), `android-chrome-192x192.png` and `android-chrome-512x512.png`.
- Export an opaque `maskable-icon.png` with essential detail inside the [safe zone](https://web.dev/articles/maskable-icon). Set the correct manifest size and purpose.
- Include `safari-pinned-tab.svg`, `mstile-150x150.png` and the `browserconfig.xml` square150x150logo entry. Check head links, launcher crops, small sizes and actual installation after running `validate-favicon-set.mjs` and `validate-pwa-kit.mjs`.

## Video discovery

- Record each original, embed, missing or retired video in `_videos.json` with route, title, source, rights, duration, dimensions, poster, captions and transcript status. Check the owner's channel and [embeddable results](https://developers.google.com/youtube/v3/docs/search/list). Verify playback on the target origin.
- For approved creative clips check [Veo 3.1](https://ai.google.dev/gemini-api/docs/video) availability and cost or choose licensed footage. Use VoiceKit for approved narration. Verify voice permissions and transcript accuracy.
- Test consent, unavailable embeds, keyboard controls, captions, descriptions and reduced motion. Preserve a static poster and accessible alternative when playback fails.

## Placement and release

- For SaaS use real screenshots with synthetic data. For portfolios show verified work. For restaurants confirm actual dishes. For nonprofits seek approval for beneficiary stories. For property listings verify each property and distinguish conceptual renders.
- Follow [quality gates](quality-gates.md#image-review-evidence). Run `validate-image-relevance.mjs` and `validate-photo-authenticity.mjs` in inventory and review modes. Inspect all six viewport captures and actual selected candidates.
- Budget ≤500KB for page images, ≤200KB each and ≤150KB for the hero. Compare AVIF, WebP and fallbacks with intrinsic dimensions and matching responsive sizes. Give the LCP image high fetch priority in initial HTML. Preload only for late discovery. Lazy-load offscreen assets.
- Render a Satori preview per public route at 1200×630 and ≤100KB. Verify the deployed preview and [release checks](build-prompts.md#public-page-verification) before closing the manifest.

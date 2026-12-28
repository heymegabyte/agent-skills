---
name: "12 build-breaking media+orchestration rules"
description: "Verify slot resolution, usage rights, editorial relevance, accessibility, delivery budgets and release evidence."
metadata:
  version: "2.0.0"
  updated: "2026-12-14"
  effort: "high"
  context: "fork"
license: "Rutgers"
compatibility:
  claude-code: ">=2.0.0"
  agentskills: ">=1.0.0"
---

# Media release rules

Apply the [media brief](SKILL.md) to each route. Use the installed site-generation skill's `media-acquisition.md` for the slot example and `quality-gates.md` for local checks. Verify available tools and record any missing evidence.

## Slot acceptance

1. Before dispatch, join every route and placement in `_media_slots.json` to its source, role, aspect, dimensions, intent, rights, cost limit and relevance floor. Verify approved uploads and source-site inventory before filling gaps.
2. Prefer authorized originals. For creative gaps prefer approved GPT Image 2 generation, then licensed stock. Verify current [capabilities](https://developers.openai.com/api/docs/guides/image-generation/) and [prices](https://developers.openai.com/api/docs/pricing/). Document unavailable options.
3. Check each generated brief for route and section, exact topic and intent, inline brand hex colors, composition and aspect, specific subject and setting, lens and lighting or illustration technique, and exclusions.
4. Reconcile `filled_by`, `filled_url` and `filled_score` with the delivered bytes. Require at least 8/10 relevance, any higher slot floor and a positive semantic match. A bakery image on a manufacturing page fails even with a high score.
5. Record reviewer, reason, placement and candidate hash. Verify named people, properties, screenshots and testimonials against approved originals. Reject misleading substitutes, unapproved marks, artifacts and watermarks.

### Retry and failure rules

- Bound concurrency by quota. Reserve worst-case costs across concurrent requests against site and daily limits. Record actual and pending charges, including retries, in the approved ledger. Check `OPENAI_DAILY_BUDGET` and `NOTEBOOKLM_DAILY_BUDGET` where applicable.
- Stop paid work for missing rates, insufficient funds or unknown authorization. Reconcile pending jobs before retrying. Stop on policy rejection. Retry transient errors with bounded backoff.
- Count initial generation and retries together across providers. Limit each slot to five attempts and post covers or planned podcast, infographic and explainer artifacts to three attempts each. Respect stricter limits.
- Record slot ID, cause, attempts and evidence in `_unfillable_slots.json`. Unresolved required slots block release. Record optional omissions and remove empty markup. A gradient needs an approved decorative role.

## Review the rendered page

- Use the site-generation checks `validate-image-relevance.mjs` and `validate-photo-authenticity.mjs` against the project root with `--inventory`. Merge candidates by ID. Record genuine decisions privately in `_image_reviews.json` with version 1 and a records array.
- Rerun both without the flag. Resolve rejected decisions (exit 1) and incomplete evidence (exit 2). An empty inventory establishes no visual result. Refresh evidence after changes to page, bytes or research.
- Inspect selected sources, CSS backgrounds, dynamic content and actual crops at all six breakpoints. Confirm decoding, subject focus, brand fidelity and legible text. Check broken requests, disabled scripts and delayed loading.
- Use [contextual alternatives](https://www.w3.org/WAI/tutorials/images/decision-tree/). Describe informative content, name image controls by action and use `alt=""` for decorative or redundant images. Repeated alternatives can be correct. Avoid automatic suffixes.

### Portraits and grids

- Prefer consistent square headshots from approved 400×400px or larger originals, displayed around 200px. Check face and shoulder framing. For missing portraits show approved initials and a visible name.
- Keep a common aspect per grid, such as 4:3 for products or 16:9 for features. With permission [crop before resizing](https://sharp.pixelplumbing.com/api-resize/) around the approved focal point. Reserve layout space and compare each rendered card with its source.

### Articles and previews

- Require a usable featured image for every article. Check the source post, listing thumbnail, hero and structured data against the published subject. Use the same source order and stricter retry limit above.
- Compose a unique [Satori](https://github.com/vercel/satori) card per public route from the title, approved artwork and brand tokens. Rasterize at 1200×630 and ≤100KB. Version by final content and update stale references.
- Verify initial [Open Graph](https://ogp.me/) metadata, absolute HTTPS image URL, matching social preview, descriptive alt, dimensions and MIME type. Fetch and decode the deployed bytes. A shared fallback cannot close a required route card.

## Delivery and reuse

- Plan six homepage images and four per subpage against the approved brief. Match media types to user tasks. Track gaps without arbitrary provider, request or video quotas.
- Review `_media_corpus.json` or the project register for creator, permissions, license, changes, source and expiry. Verify credits near the work or on a clearly linked credits page where permitted. Check separate permissions for identifiable subjects and marks. Preserve [required attribution](https://creativecommons.org/licenses/by/4.0/) and avoid publishing private records.
- Confirm authorized migrations against `_assets.json`. Check responsive candidates, styles, downloads, grouped slides, embeds and redirects. Exclude restricted third-party media from R2. Verify each approved derivative by SHA-256 against a deployed GET and retain originals until rollback checks pass.
- Reuse an approved asset only while its bytes, brief, usage rights and placement remain valid. Revisit changed or failed slots on each iteration. Retain the prior release until replacement verification succeeds.

### Images and SVG

- Start with a cold cache at each viewport. Record initial requests, then scroll through lazy content and total image bytes across both phases, including duplicate transfers. Enforce ≤500KB per page, ≤200KB per image and ≤150KB for a hero. Compare AVIF, WebP and fallbacks. Check intrinsic dimensions, `srcset`, `sizes` and the selected candidate.
- Expose the [LCP image](https://web.dev/articles/optimize-lcp) in initial HTML with `fetchpriority="high"`. Preload only for late discovery and match responsive candidates. Verify a single request. Lazy-load offscreen images.
- Optimize trusted SVG copies with the installed [SVGO preset](https://svgo.dev/docs/migrations/migration-from-v3-to-v4/). Preserve viewBox, accessible titles, descriptions and referenced IDs. Inspect inline instances for collisions and compare rendering at actual sizes. Record measured savings.

## Brand artwork

Use [Ideogram methods](30-ideogram-methods.md) for authorized creative work. Record the role, approved prompt, provenance, revision, cost and review in `_ideogram_assets.json` when used. Retain approved masters.

- Verify lockup, wordmark, monogram and icons from the approved source. Run site-generation's `validate-favicon-set.mjs` and `validate-pwa-kit.mjs`. Inspect small sizes, [maskable crops](https://web.dev/articles/maskable-icon) and installed launch screens on target devices.
- For share cards, hero posters, chapter plates and editorial headers, verify spelling and cropping. Preserve real HTML headings. For error artwork test the actual 404 and controlled 500 responses and recovery links.
- For tier badges, chapter glyphs, stat cards and quote variants, retain accessible names, ordered steps, cited values and approved wording. Keep information readable without images or motion.
- Review repeating tiles for seams and contrast. Derive approved iteration stamps from real release metadata. Keep private build details out of public assets.

## Audio, charts and video

When the [media pipeline](notebooklm-pipeline.md) applies, plan the podcast, infographic gallery and explainer in `_notebooklm.json` before building. Confirm scope and costs independently. Prepare `_podcast_source.md` from approved research and verified PDF facts. Check scripts and labels against cited sources before production.

### Podcast and discovery

- Use VoiceKit for approved two-host narration. Verify available voices and consent. Review playback, names, timing and the complete transcript on the intended route, typically `/about`. Provide native controls and user-initiated playback.
- For discovery, verify [Podcast Index access](https://podcastindex-org.github.io/docs-api/) or check the publisher's feed. Separate discovered links from generated episodes in `_podcasts.json`. Obtain permission before embedding or redistributing.
- For a syndicated show, verify one canonical feed such as `/podcast.xml`. Check [RSS](https://www.rssboard.org/rss-specification), stable episode GUIDs, unique enclosure URLs, byte lengths, MIME types, HEAD and byte-range support. Match visible content to PodcastSeries and PodcastEpisode metadata.
- Check [Apple's feed requirements](https://podcasters.apple.com/support/823-podcast-requirements) and [cover rules](https://podcasters.apple.com/support/5514-show-cover-template). For RSS use an opaque square PNG or JPEG, 1400–3000px, preferably 3000px. Verify transcript and chapter links. Submit to directories only with explicit authorization.

### Infographics

- For a three-panel gallery pair a source-backed chart, process diagram and illustration. Verify values, units, dates, legends and source links. Include an equivalent [text description or data table](https://www.w3.org/WAI/tutorials/images/complex/).
- Test captions, zoom, keyboard navigation, close and focus return. Verify data without relying on color or animation.

### Explainers and hero motion

- Place the explainer after the hero when planned. Check `_videos.json`, poster, controls, [captions, descriptions and transcript](https://www.w3.org/WAI/media/av/). For Cloudflare Stream use a [supported player](https://developers.cloudflare.com/stream/viewing-videos/using-the-stream-player/) and test the deployed embed.
- For [VideoObject and Clip](https://developers.google.com/search/docs/appearance/structured-data/video) verify title, thumbnail, publication date, duration, actual player or media URL and seekable chapter offsets. Test playback with consent granted, refused and the provider unavailable.
- Prefer a static poster by default. For authorized hero footage check the original, available Veo 3.1 generation or licensed stock. Verify mobile and desktop encodings against the approved video budget. Avoid racing paid jobs.
- Keep ambient loops muted and inline. Provide [pause controls](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html). Under reduced motion show the poster without starting playback. Verify blocked autoplay, low bandwidth and no-script behavior.

## Address and map checks

- Verify each public address and directions link against the confirmed location. Preserve text when maps are unavailable. Place an approved interactive map near the relevant contact details. Avoid repeated embeds.
- For [Maps Embed](https://developers.google.com/maps/documentation/embed/embedding-map) use an authorized, website-restricted Embed API key and a supported mode such as place with an encoded address. Verify the iframe title, referrer policy, permitted frame origin, lazy loading and consent behavior.
- Preserve labels and provider attribution. Test each location separately. Compare [LocalBusiness](https://developers.google.com/search/docs/appearance/structured-data/local-business) coordinates to the actual branch. Use an approved mapping product supporting custom pins when required.

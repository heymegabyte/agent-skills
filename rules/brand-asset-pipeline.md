---
last_reviewed: 2026-08-26
superseded_by: null
name: "brand-asset-pipeline"
priority: 2
pack: "website-build"
triggers:
  - "logo"
  - "favicon"
  - "og:image"
  - "app icon"
  - "brand asset"
paths:
  - "org:website_build"
---

# Brand Asset Pipeline

Start with the approved brand registry and the owner's source files. Record the selected wordmark and square icon separately.

## Source priority

- Match the organization and domain. Compare header artwork, manifest icons, favicon references and official brand resources.
- Verify actual image bytes, ownership and permitted transformations. Retain approved source references privately and avoid signed URLs in public metadata.
- Keep the original artwork unchanged. Use authorized light and dark variants with sufficient contrast against the intended surface.
- Generate an original concept only when commissioned. Never silently replace a crowned mark or invent a partner endorsement.

## Required output set

- Provide transparent navbar assets in approved variants. Verify small-scale legibility against both themes.
- Build `favicon.svg`, `favicon.ico`, 16, 32 and 48px PNGs and a 180px `apple-touch-icon.png`.
- Include 192 and 512px Android Chrome PNGs in the linked web manifest. Verify each URL, media type and declared size.
- Keep `safari-pinned-tab.svg`, `mstile-150x150.png` and `browserconfig.xml` where required by the project profile.

## Maskable artwork

- Provide a dedicated opaque maskable icon and a separate ordinary icon. Declare each purpose accurately.
- Keep essential details inside the centered safe circle with radius 40% of the image width. Preview round and rounded-square crops.

## Production checks

- After source approval, generate independent variants concurrently under one change owner. Review the actual outputs at 16px and full size.
- Produce a 1200×630 branded share card ≤100KB per public route. Verify title, contrast, absolute URL and preview metadata.
- Check deployed status, content type and decoded dimensions. Reject HTML fallbacks, placeholder marks and clipped text.
- Follow [[logo-contrast]], [[image-quality]] and [[image-optimization]].

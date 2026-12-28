---
last_reviewed: 2026-06-29
superseded_by: null
name: "image-optimization"
priority: 2
pack: "media"
triggers:
  - "image optimization"
  - "avif"
  - "webp"
  - "srcset"
  - "responsive image"
  - "lazy load"
paths:
  - "org:website_build"
---

# Image Optimization

Size each derivative for the rendered slot and validate the bytes actually delivered. Apply tighter project or pipeline limits first.

## Use-based size targets

- Plan 5–50KB for icons, 40–120KB for thumbnails, 80–250KB for content and 250–500KB for hero assets. Smaller clear images are welcome.
- Reserve 400–900KB downloads for justified detail views. Load on demand and avoid shipping raw originals.
- Keep above-the-fold images under 1MB and target under 2MB for the page. Count actual requests at each breakpoint.
- Where the [media pipeline](../12-media-orchestration/image-optimization.md) applies, enforce its stricter limits.
- Those limits are ≤150KB per hero, ≤200KB per image, ≤500KB per page and ≤100KB per route preview card.

## Formats and compression

- Start with AVIF or WebP for photos, JPEG or PNG for fallback, and reviewed SVG for simple graphics.
- For 0–100 quality encoders try AVIF 45–65, WebP 70–82 and JPEG 72–82. Compare texture and text after decoding before selecting a setting.
- Generate each format separately with Sharp or the approved image service. Record the dimensions and format of every actual output.

## Responsive rules

- Derive widths from real slots and device density. Consider 320, 640, 960, 1280 and 1920px, cap at source width and deduplicate.
- Pair width descriptors in `srcset` with accurate `sizes`. Use `picture` for art direction or format selection and always supply an `img` fallback.
- Set intrinsic width and height. Reserve the correct aspect ratio for each crop. Keep important content in semantic images.

## Loading rules

- Expose the likely LCP image in initial HTML. Avoid lazy loading visible images. Use high fetch priority sparingly for the measured critical asset.
- Lazy-load distant images. Preload only when discovery is late and the candidate, URL and credentials match the actual request.

## Acceptance

- Inspect `currentSrc`, network transfer, decoded dimensions and visible quality under cold-cache mobile and desktop conditions.
- Verify LCP, CLS and INP against [[quality-metrics]]. Check failed requests, missing alt text and duplicate downloads.
- Before removing unused files inspect generated references, feeds, metadata and external consumers. Preserve originals and recovery copies.

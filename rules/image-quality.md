---
last_reviewed: 2026-06-29
superseded_by: null
name: "image-quality"
priority: 3
pack: "media"
triggers:
  - "image"
  - "photo"
  - "hero image"
paths:
  - "org:website_build"
---

# Image Sourcing + Generation Quality

Choose an image that supports the user's task. Use authentic photography for real people, places and events. Use diagrams for explanations and decorative imagery for atmosphere.

## Research and rights

- Start with the supplied archive and the institution's approved media. Check at least three searches per open slot before generating decorative alternatives.
- Follow discovery results to the item record in Commons, a library, a local archive or a licensed collection. Check subject, date, creator and context.
- Verify redistribution, attribution and modification rights. Search visibility, credit or a social post alone provides no license.
- Avoid generic stock including Unsplash, Pexels and commercial libraries unless expressly approved. Never substitute unrelated imagery for evidence.

## Download workflow

- Keep originals and permission records in approved storage. Verify actual image type, dimensions and orientation before processing.
- Store source page, creator, license, capture date if known and edit history in the asset record. Publish only approved credit fields in `_credits.json`.
- Render required attribution visibly. Remove sensitive location metadata and private URLs from public outputs.
- Serve approved derivatives from project storage. Inspect rendered URLs, responsive sources and backgrounds for unauthorized hotlinks.

## Upscaling and generated decoration

- Preserve documentary originals. Prefer a smaller layout over inventing pixels. Follow [[timeline-authenticity]] for historical material.
- For permitted enhancements record tool, original dimensions, output dimensions and changes. Compare at actual size for altered faces, lettering and texture.
- Keep generated scenes out of timelines, testimonials, staff profiles, project evidence and before/after comparisons.
- For decorative work specify the subject, light, composition, house palette, target aspect ratio and safe crop. Record synthetic origin and label where needed.

## Acceptance

- Inspect mobile and desktop crops, anatomy, artifacts, text, contrast and consistency. Target visual QA ≥9/10 and record specific defects for revision.
- Use concise contextual alt text for informative images and empty alt text for decoration. Give diagrams a detailed equivalent.
- Verify decoding, responsive selection and budgets using [[image-optimization]].

## Programmatic OG cards

- Render the actual public route title and approved brand into a 1200×630 card ≤100KB. Check text overflow and font availability.
- Confirm the absolute `og:image` URL serves the expected image without authentication. Include descriptive `og:image:alt` and verify the preview.

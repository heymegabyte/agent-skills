---
name: "lightbox-classifier"
description: "Authorize zoom for verified content images, group related images, preserve captions and test keyboard and pointer behavior."
updated: "2026-12-14"
---

# Lightbox eligibility

Use [image profiling](image-profiling.md) to review each full-size asset before rendering its trigger. Bind the review to the asset hash and placement. Recompute eligibility when either changes.

## Eligibility rule

- Measure the decoded, orientation-corrected source in pixels. A thumbnail's CSS size or browser density-adjusted width cannot establish the original resolution.
- Review quality independently of topic relevance. Require quality ≥7/10 and relevance ≥8/10 or the higher slot floor. Missing evidence leaves the image unzoomable.
- Require at least 1024×768 source pixels. Team portraits require at least 1024×1024 and approval for enlarged display.
- Exclude logos, institutional marks, social icons, favicons, decorative backgrounds, linked thumbnails, external video posters and images in before/after controls.
- Decode and validate profile data before using this function. Assign the role from the actual placement and preserve a stricter per-slot relevance requirement.

```ts
interface ImageProfile {
  kind: string;
  role: string;
  width: number;
  height: number;
  quality_score: number;
  relevance_score: number;
  relevance_floor: number;
  approved_for_zoom: boolean;
}

function inferLightboxEligibility(p: ImageProfile): boolean {
  return p.approved_for_zoom === true &&
    ['photo', 'illustration', 'screenshot', 'diagram'].includes(p.kind) &&
    ['content', 'portrait'].includes(p.role) &&
    Number.isSafeInteger(p.width) && p.width >= 1024 &&
    Number.isSafeInteger(p.height) && p.height >= (p.role === 'portrait' ? 1024 : 768) &&
    Number.isFinite(p.quality_score) && p.quality_score >= 7 && p.quality_score <= 10 &&
    Number.isFinite(p.relevance_floor) && p.relevance_floor >= 0 && p.relevance_floor <= 10 &&
    Number.isFinite(p.relevance_score) && p.relevance_score >= Math.max(8, p.relevance_floor) &&
    p.relevance_score <= 10;
}
```

## Grouping and captions

- Give related eligible images in one section a shared, page-unique `data-gallery` value. Give a standalone zoom trigger a `data-lightbox` value. These attributes never override the profile.
- Keep logos in a separate static row. Use an ordinary link with an accessible destination name when appropriate. In mixed grids expose zoom controls only for eligible content.
- Prefer the approved source caption. If absent, use the [internal review process](../07-quality-and-verification/visual-inspection-loop.md) to propose a brief description of visible content. Confirm names and claims separately.
- Store title, description, credit and source link where available. Present matching captions in the grid and modal. Preserve required attribution and verify the project caption target of 7:1 against the actual background.
- Choose alt text for each placement. Use empty alt text for decorative images. Give a zoom button a concise accessible name describing the action and subject. Avoid repeating the full caption.

## Interaction and verification

1. Use a real button for each enabled trigger, with visible focus and a target at least 24×24 CSS pixels. Show a zoom cursor only when activation works. Never nest controls in links.
2. Open a named modal with focus inside, a visible close button and inert background. Keep Tab and Shift+Tab inside, close with Escape and restore focus to the trigger. If removed, focus a logical successor in the gallery.
3. Test pointer, Enter and Space on each eligible trigger across required viewports. Assert the correct full-size image loads, the caption matches and navigation stays inside the selected group.
4. Test negative cases with logos, decorative photos, sources known to be broken before activation, undersized assets and missing scores. Assert that no zoom control or dialog appears even when a gallery attribute is present.
5. Test deferred images after loading. When the enlarged asset fails after opening, announce an actionable error inside the dialog and preserve a working close control. Record the route, asset hash and observed outcome.

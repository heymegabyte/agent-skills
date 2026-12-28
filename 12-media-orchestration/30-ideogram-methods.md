---
name: "30 Ideogram Methods"
description: "Choose from thirty media treatments. Preserve approved originals, check planned costs and verify each delivered asset."
updated: "2026-12-14"
---

# Thirty media methods for an approved brief

The original project asked for thirty creative uses of Ideogram. Treat these as design choices. The route plan determines required placements. A required placement can use an approved original without any generation.

## Plan and source the slot

- Inventory approved originals first. Preserve existing logos, verified portraits, product captures, locations and source documents. Confirm rights, consent, credit and permitted transformations.
- For a creative gap, follow the [media brief](SKILL.md). Prefer authorized GPT Image 2 generation, then licensed stock. Use Ideogram for explicitly approved creative work such as a new mark. Check model access and rates first.
- Record each placement in `_media_slots.json`. Join the slot ID to permissions, cost limits, consumer, method number, fallback, candidate and reviewer. Keep generation inputs and decisions private.
- Use this planned slot with the [model-specific example](media-prompts.md). The two legacy prompt fields describe creative intent and exclusions. Delivery dimensions can differ from the requested canvas.

```json
{
  "slot_id": "home.hero",
  "route": "/",
  "section": "hero",
  "role": "illustration",
  "required": true,
  "aspect": "16:9",
  "min_dims": [1920, 1080],
  "topic_keywords": ["repair", "bicycles"],
  "topic_intent": "Introduce a bicycle repair workshop",
  "brand_palette": ["#060610", "#00E5FF"],
  "preferred_motion": "static",
  "source_chain": ["original", "generation", "licensed_stock"],
  "dalle_prompt": "Introduce a bicycle repair workshop. A mechanic fits a wheel on the right of a wide 16:9 bench scene. Use layered #060610 paper with #00E5FF edges in soft window light. Leave the left third clear.",
  "negative_prompt": "Exclude lettering, watermarks and logos.",
  "relevance_floor": 8,
  "filled_by": null,
  "filled_url": null,
  "filled_score": null,
  "regen_attempts": 0
}
```

## Choose the treatment

Combine the composition below with the route, subject, approved palette, technique, aspect and exclusions from the [prompt templates](templates/PROMPTS.md). Verify every alternative against the same brief. Removing optional decoration must leave the task usable.

### 1 — Route hero

- **Brief** — Frame a wide scene around one action. Reserve quiet space for the live heading. Check the focal point on a phone.
- **Fallback** — Use the approved source hero and a separate narrow crop.

### 2 — Open Graph card

- **Brief** — Place one motif opposite the title. Compose the actual title and approved mark with [Satori](og-image-generation.md) at 1200×630 and ≤100KB.
- **Fallback** — Recompose with approved route art. A generic image cannot clear the route check.

### 3 — X preview

- **Brief** — Check the route card at the destination crop. Keep names, faces and the subject inside the shared visible area.
- **Fallback** — Reuse the verified route card if it fits. Check `twitter:image` and its alternative in initial HTML.

### 4 — Section divider

- **Brief** — Run a single contour across a wide strip between the feature list and pricing.
- **Fallback** — Use a CSS border and keep the section heading.

### 5 — Parallax layers

- **Brief** — Separate foreground leaves, midground shapes and sky. Inspect alpha edges and scroll behavior before enabling depth.
- **Fallback** — Flatten the scene for reduced motion and provide an accessible pause control for sustained movement.

### 6 — Article thumbnail

- **Brief** — Crop the featured image to the listing grid. Keep one recognizable detail at the smallest size.
- **Fallback** — Select another authorized image that describes the article. Check thumbnail, hero and preview together.

### 7 — Statistic icon

- **Brief** — Pair a simple outline of the counted object with a cited HTML value and unit.
- **Fallback** — Keep value, label and source in text. Hide redundant decoration from assistive technology.

### 8 — Testimonial frame

- **Brief** — Place a restrained border behind an approved portrait. Preserve the real attribution and quote.
- **Fallback** — Use approved initials and the visible name. Never invent an endorser.

### 9 — Tier badge

- **Brief** — Vary the number of petals in a medallion. Place each approved amount and benefit alongside it in text.
- **Fallback** — Show the tier names, amounts and selected state without relying on color.

### 10 — Role illustration

- **Brief** — Show the activity from the side with tools in context. Label conceptual artwork when it could imply a real staff member.
- **Fallback** — Pair a role description with an approved tool icon.

### 11 — Timeline scene

- **Brief** — Illustrate a documented object from the era. Cite the source and label reconstructions.
- **Fallback** — Display verified dates and narrative with an archival credit where applicable.

### 12 — Missing page mascot

- **Brief** — Put an original guide character next to a plain-language explanation and recovery links.
- **Fallback** — Remove the illustration. Test the actual 404 status and homepage link.

### 13 — Donation confirmation

- **Brief** — Use a short burst of paper shapes only after confirmed success. Avoid flashing and announce the result once.
- **Fallback** — Keep the confirmation static, including under reduced motion.

### 14 — Newsletter invitation

- **Brief** — Draw an opening envelope beside the form, leaving space for labels and consent text.
- **Fallback** — Retain visible labels, submission feedback and keyboard access.

### 15 — Email header

- **Brief** — Compose a shallow banner around the approved mark. Test SES templates with remote images disabled.
- **Fallback** — Keep the sender, purpose and action in live text and provide a plain-text alternative.

### 16 — Report cover

- **Brief** — Align the illustration below a selectable report title and year. Proof A4 output with the actual margins.
- **Fallback** — Use a typographic cover with a verified publication date.

### 17 — Editorial spread

- **Brief** — Compose three separately credited views of a place, action and detail. Preserve the narrative order.
- **Fallback** — Stack the same images and captions in one column.

### 18 — Sticker set

- **Brief** — Draw distinct silhouettes with an outline visible on light and dark surfaces. Export and check each cut individually.
- **Fallback** — Offer only approved individual files. Confirm reproduction rights before print or workspace distribution.

### 19 — Loading illustration

- **Brief** — Pair one static preparation sketch with a concise status while content loads.
- **Fallback** — Keep a text status, timeout handling and a retry action independent of image delivery.

### 20 — Optional discovery

- **Brief** — Reveal a playful detail through a labeled button operable by touch and keyboard.
- **Fallback** — Omit the bonus. Keep all core content available without a hidden sequence.

### 21 — Theme variants

- **Brief** — Check one approved source on both surfaces first. Adjust the backdrop or provide separate crops only where necessary.
- **Fallback** — Use a neutral backing and test the chosen theme as well as system preference.

### 22 — Motion poster

- **Brief** — Choose a meaningful frame from the approved video. Compare the poster with the initial playback crop.
- **Fallback** — Under reduced motion show a still without starting playback. Keep explicit play and pause controls.

### 23 — Logo lockups

- **Brief** — Arrange approved vector mark and wordmark masters horizontally and vertically using the brand clear space.
- **Fallback** — Use an authorized existing variant. Route new proposals through brand approval before replacing masters.

### 24 — Maskable icon

- **Brief** — Place essential artwork inside the centered safe circle of radius 40% of the square width. Extend the background to the edges.
- **Fallback** — Retain a verified ordinary icon separately. Test maskable assets under different shapes before marking the requirement complete.

### 25 — Apple touch icon

- **Brief** — Export the approved symbol on an opaque square background. Inspect the project’s 180×180 PNG on an installed shortcut.
- **Fallback** — Restore the verified prior touch icon and check the actual link target.

### 26 — Pointer cue

- **Brief** — Keep the native cursor. Place the brand accent inside the interactive target, with a visible keyboard focus state.
- **Fallback** — Use standard control affordances without a custom pointer.

### 27 — Footer mark

- **Brief** — Place a decorative approved monogram behind an empty margin, clear of legal text and links.
- **Fallback** — Remove the mark if it competes with content or reduces contrast.

### 28 — Press artwork

- **Brief** — Select the highest suitable authorized original. Check the required print size, pixel dimensions, color profile and permitted uses.
- **Fallback** — Offer a smaller accurately labeled download when approved. Obtain a real master for higher-resolution requirements.

### 29 — Channel variants

- **Brief** — Recompose the approved subject for the requested square, wide and portrait destinations. Verify the current channel specifications and preview.
- **Fallback** — Offer the canonical link where file sharing is unavailable. Confirm authorization before publishing.

### 30 — Ticker or progress glyph

- **Brief** — Repeat a small decorative motif with a readable stationary message. Supply a pause option for scrolling content.
- **Fallback** — Provide static text and a labeled progress indicator when progress is meaningful.

## Check the cost before dispatch

For authorized Ideogram work, request a [price quote](https://developer.ideogram.ai/v2/ideogram-api/price-quotes) for each exact request. The USD amount already covers its quantity. Use the upper bound for estimates. This local example checks only the monetary arithmetic for USD funding.

```js
export function planMicros(quotes, siteRemaining, dailyRemaining) {
  const amount = value => Number.isSafeInteger(value) && value >= 0;
  if (!Array.isArray(quotes) || !quotes.length || !amount(siteRemaining) || !amount(dailyRemaining))
    throw new Error('Missing plan or remaining budget');
  let total = 0;
  for (const q of quotes) {
    if (q?.object !== 'price_quote' || !amount(q.usd_micros)) throw new Error('Invalid quote');
    const cost = q.qualifier === 'exact' ? q.usd_micros :
      q.qualifier === 'estimate' ? q.upper_bound_usd_micros : undefined;
    if (!amount(cost) || cost < q.usd_micros) throw new Error('Unbounded cost');
    total += cost;
    if (!amount(total) || total > Math.min(siteRemaining, dailyRemaining))
      throw new Error('Budget exceeded');
  }
  return total;
}
```

- Recheck the rate and available balance at submission. For credit funding track `credit_millis` and verify any possible cash charge separately. Stop for missing rates or approvals.
- Deduct paid and pending work before computing remaining limits. Reserve the batch atomically in the approved ledger before dispatch. A local calculation cannot reserve funds.
- Follow [release limits](build-breaking-rules.md) across providers. Include the initial generation in five attempts per slot and three attempts for article covers or planned podcast, infographic and explainer artifacts. Respect tighter limits.
- Stop on policy rejection. Reconcile pending work and actual charges before a retry. An ambiguous timeout may already have incurred a charge.

## Reuse and release

1. Store each approved Ideogram brief, provenance, slot, revision, cost and decision privately in `_ideogram_assets.json`. Join to `_image_briefs.json` and candidate reviews.
2. Fingerprint the resolved request, model version, source digests, brand revision, crop and output settings with SHA-256 over canonical JSON. Recheck the saved file’s own digest, decoding, rights, review and intended placement before reuse.
3. Record `filled_by`, `filled_url` and `filled_score` against the actual derivative. Require a semantic match, at least 8/10 relevance and any higher slot floor. Record reviewer and rationale. Regenerate only with approval.
4. Inspect [optimized assets](image-optimization.md) across the six viewports. Verify captions, alternative text, motion controls and real request outcomes. Preserve required credits and confirm deployed bytes.
5. Record unresolved slots in `_unfillable_slots.json`. Unresolved required slots block release. For optional omissions remove empty markup and retain the omission reason.

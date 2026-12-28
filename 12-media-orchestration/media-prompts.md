---
name: "media-prompts"
description: "Write evidence-based image and video briefs, prepare optional Ideogram quotes and compare results with the intended placement."
updated: "2026-12-14"
---

# Write a media brief

## Establish the source

- Start with approved originals and check rights for the requested destination, edit and distribution. Preserve real people, places, testimonials, logos and documentary evidence.
- Capture a working product in a browser against the approved release with synthetic data. Label conceptual scenes and keep private material out of external prompts.
- Apply the [media release rules](build-breaking-rules.md). For creative gaps prefer approved GPT Image 2 generation, then licensed stock. Use Ideogram when specifically approved. For stock, verify the item license and credit before use.

## Describe one placement

1. Record slot ID, route, section, public topic and `topic_intent`. Identify what the visitor should understand.
2. Supply actual hex values from the approved palette. Use cyan #00E5FF and violet #7C3AED on #060610 only where they fit the brand.
3. Describe subject placement, negative space, aspect and critical mobile crop. Record target dimensions separately from provider settings.
4. Give the subject, action and setting in plain language. Identify which details come from the source.
5. Specify the lens, lighting, depth or illustration technique. For example, place the scene in layers of cut paper with soft light from a high window.
6. Name exclusions and preserve the original brief for comparison. Use the provider’s supported controls for output, references and transparency.

Use the [working templates](templates/PROMPTS.md) to fill the brief. Resolve all placeholders before dispatch. Test color, contrast, type and composition on the actual derivative.

## Logo exploration

- **Horizontal lockup** — Sketch an open geometric emblem on the left and keep a clear baseline for the approved name. Compose the wordmark from licensed type and verify spelling separately.
- **Icon or monogram** — Reduce a distinctive feature to a single silhouette. Inspect actual small sizes and transparent edges on the intended themes.
- **Wordmark** — Specify the exact approved name in quotation marks for exploration. Compare spacing, punctuation and glyphs to the master. Preserve an approved vector source for production.
- Obtain explicit approval for a new identity. A vector-like suggestion can still be raster artwork. Verify the actual file type, alpha and editable paths.

## Route previews

Compose the final title, logo and approved artwork in the [route card renderer](og-image-generation.md) at 1200×630 and ≤100KB. Preview the crop and verify initial HTML metadata, alt text and [versioned delivery](og-card-pipeline.md) before publication.

## Video planning

- Prefer a still when motion adds little. For approved video, check original footage, available Veo 3.1 capabilities and licensed stock against the budget.
- Plan opening, action and closing frames. Match the supported duration, aspect and reference mode of the selected model. Capture real navigation in the application.
- Verify poster, user controls, captions, description and transcript as applicable. Check the reduced-motion path before enabling autoplay.

## Ideogram request example

This optional example uses the [Ideogram 4.0 v2 schema](https://developer.ideogram.ai/v2/api-reference/images/generate/ideogram-4.md). Select an available [model](https://developer.ideogram.ai/v2/ideogram-api/models) first. Rebuild the payload for a different endpoint.

For an approved quote, the server uses `POST /v2/image/generate/ideogram-4?dry_run=true` on `https://api.ideogram.ai` with an `Api-Key` header and `application/json`. Keep credentials out of prompts, artifacts and browser code. The following payload matches the [catalog slot](30-ideogram-methods.md).

```json
{
  "prompt": "Introduce a bicycle repair workshop. A mechanic fits a wheel on the right of a wide 16:9 bench scene. Use layered #060610 paper with #00E5FF edges in soft window light. Leave the left third clear. Exclude lettering, watermarks and logos.",
  "resolution": "2560x1440",
  "rendering_speed": "default",
  "magic_prompt": "off",
  "num_images": 1,
  "async": true
}
```

- The [quote](https://developer.ideogram.ai/v2/ideogram-api/price-quotes) checks request shape and price. It provides no generation, moderation result, budget reservation or publication approval.
- Use the private cost ledger and confirm the exact approved request before a paid submission. Check current price, balance, request limits and funding source. Stop on uncertainty.
- For an authorized asynchronous submission, retain the returned `generation_id` before polling `GET /v2/generations/{generation_id}` with bounded backoff and a deadline. Reconcile an ambiguous outcome before resubmitting.
- Follow the [production integration guide](https://developer.ideogram.ai/v2/ideogram-api/production-integration). Retrieve successful files promptly before temporary URLs expire. Record actual cost, verified bytes and review evidence. Publish only approved derivatives.

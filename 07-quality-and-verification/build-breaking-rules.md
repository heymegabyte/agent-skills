---
name: "07 build-breaking validators"
description: "Verify navigation, media, structured data, contrast, forms and release evidence. Pair packaged static checks with real browser journeys."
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

# Release verification

Use the commands under `15-site-generation/` from the catalog root. Keep static results, browser traces and human review tied to the same release. Missing required evidence blocks completion.

## Contacts and destinations

- Link published contacts with `mailto:` and `tel:`. Use a verified international telephone number with its country code and readable local formatting.
- Encode mail subject and body parameters. Keep private contact fields out of public links.
- Link relevant institutions, publications, products, profiles and identifiers to verified canonical destinations. Use descriptive text and a real `href`.
- Prefer the same tab. When a new tab is necessary, warn users and set `rel="noopener"`. Apply referrer policy according to the project.

## Postal addresses

- Use `<address>` for contact details of the page or article owner. Mark up unrelated venues and directions as ordinary content.
- Compare public names, addresses and phone numbers against approved records. Test international layouts and confirm the destination with the owner.
- For a visitable location, build a Maps directions URL with `api=1` and `destination` using `URLSearchParams`. Use a verified place ID for ambiguous names.
- Keep mailing-only addresses readable. Offer a Maps search with `api=1` and `query` only when it helps the visitor.

## Outbound links

- Collect external HTTP links from generated pages and rendered states. Verify the final public destination and expected content with an approved browser or client.
- A HEAD response is preliminary. For unsupported HEAD requests, check a safe public GET. Record each redirect and stop after five hops or a loop.
- Replace confirmed missing pages with verified canonical sources. Recheck the supporting passage after a change.
- Record access restrictions, timeouts, rate limits and server errors as unresolved. Respect retry guidance and keep required failures visible.

## Internal navigation

- Derive links from the router and actual corpus records. Include aliases and redirect destinations. Verify paths, queries and fragments.
- Run `validate-internal-links.mjs <dist-dir> [routes-manifest.json]`. Follow links from the homepage after hydration and on direct load.
- Check visible content and final URL. A success status on an empty shell or a missing-record screen fails.
- Count unique useful destinations inside the homepage main content separately. Aim for five when the route plan supports them. Avoid duplicate or invented pages.

## Images

- Run `validate-assets.mjs <dist-dir>`. Exercise responsive sources, lazy images, background layers, sliders and absolute same-site URLs on every route.
- Scroll into view, await decoding, then inspect the selected source and intrinsic dimensions. Inspect CSS images in the rendered scene.
- Record the page, element, viewport, failed URL and observed outcome. Check usage rights and attribution even when an external asset loads.

## JSX and text

- Put intended Unicode text in JavaScript values. React renders an interpolated string containing `&amp;` literally. JSX text and HTML have different parsing rules.
- Review `validate-html-entities.mjs <build-dir>` matches in context. Valid serialized HTML can contain character references. Compare the rendered text with approved copy.
- Check punctuation, nonbreaking spaces, accessible names and examples after hydration. Keep browser console output free of hydration errors.

## Headings and landmarks

- Require one visible descriptive `h1` per route under this project convention. Check heading levels in reading order and the accessibility tree.
- Give the page a header, primary navigation, one active main region and footer. Section headers and footers can occur within articles.
- Distinguish navigation regions with different purposes by name. Use the same label for repeated identical navigation.
- Make the first keyboard stop a skip link to `#main`. Show it on focus. Give the unique main target `tabIndex={-1}` in JSX and check that Tab continues inside the content.

## Structured data

Use the shared JSON-LD component. Serialize plain data once at the script boundary. Preserve ordinary spaces and confirm the text parses back to the same object.

```js
export function serializeJsonLd(data) {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
```

- Run `validate-jsonld-schema.mjs <build-dir>`. Compare every type, claim and URL with visible content. Check eligibility for each relevant search feature separately.
- On hierarchical detail pages show an ordered trail in a labeled breadcrumb navigation region. Link ancestors and identify the current page.
- Match `BreadcrumbList` names, URLs and one-based positions to that hierarchy. Check each destination. URL depth alone cannot determine the user journey.

## Contrast and interaction

- Run `validate-color-contrast.mjs <build-dir>` for static declarations. Investigate incomplete measurements.
- Test all six sizes and applicable states with automated and manual checks. Inspect overlays, images, gradients and transparency at the text location.
- Require WCAG AA ratios of 4.5:1 for normal text and 3:1 for large text (18pt or 14pt bold). Use unrounded values.
- Include visible links and meaningful text even if hidden from assistive technology. Check focus and control boundaries separately.
- Record the selector, state, viewport, foreground, background, ratio, threshold and screenshot. Escalate ambiguous backgrounds for manual measurement.

## Recommendations and iteration

- Record findings, evidence, owner and disposition. Resolve authorized high-value changes and retest. Document decisions on remaining proposals.
- Repeat review until two passes identify no further justified changes. Time or iteration limits cannot clear unresolved requirements.
- Compare the candidate with the last passing release. Rebuild dependent outputs after shared changes. Verify the full release even when the patch is small.
- Record changed files, runtime and known costs. Use comparable samples for performance trends. Investigate regressions even if a combined score rises.

## Independent review and release

- Review brand fidelity, accessibility and editorial voice independently. Record specific findings without quotas. Reproduce fixes with fresh evidence.
- Follow the [visual inspection loop](visual-inspection-loop.md) for all six sizes and independent homepage, hero and brand checks. Require 9/10 or the stricter project threshold from each required visual reviewer.
- Keep per-category Lighthouse results, field performance and functional outcomes separate. Enforce each project threshold independently.
- Verify release identity, homepage journeys, required assets and real outcomes after authorized publication. Retain a known-good recovery revision.

## Form behavior

- Provide labels, requirements and format examples before submission. Keep client checks consistent with authoritative server validation.
- For invalid input, retain valid entries. Associate specific errors using `aria-describedby` and set `aria-invalid="true"` on affected controls.
- Focus the first invalid field or a linked summary. Announce dynamic feedback once. Supply deterministic messages even when external services are unavailable.
- Clear corrected errors. Preserve input on recoverable failure. Confirm success only after the intended outcome and respect reduced motion.

## Field checks

- Use email controls for syntax and a confirmation flow where ownership matters. Accept international telephone and postal formats for supported regions.
- Parse URLs against permitted schemes. Validate real calendar dates in the business time zone. Apply future-only rules only when required.
- Check full numeric input, finite values and bounds. Use exact amounts at the supported currency precision and check permitted signs.
- Enforce string lengths and allowed choices. Validate uploaded content, size and type on the server. Render rich text with the approved sanitizer.
- Exercise keyboard-only completion, empty and malformed input, boundary values, server errors, duplicate submission prevention and success using synthetic data.

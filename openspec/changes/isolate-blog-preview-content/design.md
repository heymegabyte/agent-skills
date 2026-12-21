# Preview static article content safely

The article renderer returned unescaped JSON inside script data. A literal closing tag in a title truncated the structured data. Figures also shared the HTML document tree. Preserve the graph values through JSON escapes and move each static SVG into a separate image resource.

## Compatibility and limits

- A preview host needs an [image policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/img-src) permitting data URLs. Do not broaden a production policy automatically. A host requiring same-origin files should supply reviewed static image assets.
- Figures must be self-contained. Image mode restricts scripts, page styles and external resources. Keep text equivalents and captions in HTML. This adapter does not sanitize arbitrary HTML supplied to the low-level layout function.
- Workspace modules and published revision inputs remain trusted owner responsibilities. No site, approval, release record or remote content changed.

## Section review

### bin/estate-blog-publish.ts

- Lines 1–14. Keep the [CLI entrypoint](https://nodejs.org/api/esm.html) disabled even without workspace renderers.
- Lines 15–109. Separate image geometry, article fields and [source citations](https://schema.org/citation) from proof of publication.
- Lines 110–149. Resolve the configured project parent and keep the two suggestion waves descriptive. [Editorial guidance](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) requires checking the actual subject before publishing.
- Lines 150–171. Compare initial suggestions against the [Workers overview](https://developers.cloudflare.com/workers/) and [design token reports](https://www.designtokens.org/tr/2025.10/). Tool documentation cannot substantiate a specific project's claimed results.
- Lines 172–213. Exercise all local-service and media suggestions through metadata inference. Keep [firsthand experience claims](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) pending owner evidence.
- Lines 214–303. Check second-wave titles and slugs without inferring service availability or performance from [suggested topics](https://developers.google.com/search/docs/fundamentals/creating-helpful-content).
- Lines 304–339. Preserve the project name and domain distinction. The accessibility claims in suggestions still require [measured contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).
- Lines 340–408. Treat infrastructure and deployment descriptions as proposed angles. Verify the product configuration before making [factual claims](https://developers.google.com/search/docs/fundamentals/creating-helpful-content).
- Lines 409–494. Keep the remaining workstation, service and productivity entries as [topic suggestions](https://developers.google.com/search/docs/fundamentals/creating-helpful-content). The catalog test covers all 56 entries and refuses metadata-only publication.
- Lines 495–544. Check physical project and manifest types with [filesystem metadata](https://nodejs.org/api/fs.html). Read dependency and script names without invoking project code.
- Lines 545–623. Keep [fenced code](https://spec.commonmark.org/0.31.2/#fenced-code-blocks) separate from prose counts. Word counts and vocabulary checks are editorial heuristics.
- Lines 624–646. Reject raw whitespace, controls and backslashes before [URL normalization](https://url.spec.whatwg.org/). Retain calendar checks and explicit offsets for [timestamps](https://www.rfc-editor.org/rfc/rfc3339).
- Lines 647–696. Check scope, matching artifacts and positive dimensions. Preserve only supplied [image geometry](https://html.spec.whatwg.org/multipage/images.html#the-img-element).
- Lines 697–805. Reject duplicate visual references and repeated citation numbers. Keep each [fragment target](https://html.spec.whatwg.org/multipage/dom.html#the-id-attribute) unambiguous.
- Lines 806–855. Verify recursive [Slate nodes](https://docs.slatejs.org/concepts/02-nodes), revision identity and block count before returning a preview.
- Lines 856–877. Keep bibliography and workflow reads bound to the requested slug. A [citation](https://schema.org/citation) does not itself establish a release decision.
- Lines 878–956. Keep [workspace module loading](https://nodejs.org/api/module.html) lazy. Select one source tree and preserve initialization causes.
- Lines 957–989. Validate positive, unique [anchor numbers](https://html.spec.whatwg.org/multipage/dom.html#the-id-attribute) even for direct widget calls before loading optional code.
- Lines 990–1045. Keep static images responsive and preserve surrounding chart, bibliography and editor styles. Check [reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) at narrow widths.
- Lines 1046–1139. Preserve [skip navigation](https://www.w3.org/WAI/WCAG22/Understanding/bypass-blocks.html) and supplied [Open Graph image fields](https://ogp.me/). The caller owns raw body markup.
- Lines 1140–1145. Both graph types serialize literal less-than characters with JSON escapes before entering [HTML script data](https://html.spec.whatwg.org/multipage/scripting.html#restrictions-for-contents-of-script-elements).
- Lines 1146–1159. Supply the [SVG namespace](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/Namespaces_crash_course) when absent on ordinary roots. Encode UTF-8 with [Buffer](https://nodejs.org/api/buffer.html) and render in [image mode](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/SVG_as_an_image).
- Lines 1160–1211. Validate every grid image before loading the renderer. Keep [ItemList](https://schema.org/ItemList) positions aligned with displayed order.
- Lines 1212–1263. Validate related card images and retain [figure descriptions](https://www.w3.org/WAI/tutorials/images/complex/) and captions. Preserve widget rendering through the trusted package.
- Lines 1264–1310. Limit related cards to desk siblings. Keep article context, evidence and [citation URLs](https://schema.org/citation) associated with the article.
- Lines 1311–1358. Adjust only the matching article image and preserve other graph nodes. Confirm the [article graph](https://developers.google.com/search/docs/appearance/structured-data/article) round-trips through the shared serializer.
- Lines 1359–1388. Preserve separate new and edit [canonical URLs](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) and the editor's live [status region](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html).

### tests/estate-blog-publish.test.ts

- Lines 1–122. Create temporary renderer doubles and bind the owner decisions to the selected revision. Clean up with [test hooks](https://nodejs.org/api/test.html).
- Lines 123–159. Check every catalog entry, revision chronology, geometry and [unique source anchors](https://html.spec.whatwg.org/multipage/dom.html#the-id-attribute).
- Lines 160–203. Inspect [social image metadata](https://ogp.me/), figure text, links and the editor return path.
- Lines 204–230. Parse both graphs and decode the static [image data URL](https://developer.mozilla.org/en-US/docs/Web/URI/Reference/Schemes/data). Confirm the caption, Unicode title and geometry survive.
- Lines 231–258. Reject invalid bibliography numbers and [ambiguous URLs](https://nodejs.org/api/url.html) in document, grid and related-card calls.

### package.json

- Lines 65–65. Include the TypeScript preview suite in the normal [test runner](https://nodejs.org/api/test.html) alongside the existing readback and module loading checks.

## Local verification

The installed theme.tools blog distribution rendered a synthetic article and collection in a [Playwright browser](https://playwright.dev/docs/api/class-browser) with network requests blocked. At 320, 375, 480, 768, 1024 and 1440 CSS pixels the figure decoded inside the viewport. The title survived both JSON round trips. No publication or live content policy was tested.

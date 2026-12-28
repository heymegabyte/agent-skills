# Media review handoff

Use one slot example and link the release guide to it. Keep evidence checks separate from editorial planning targets. Local checks cover built files and signed-off reviews. Browser testing covers crops, consent and selected sources. An immutable digest identifies a published file while its private record retains placement-specific decisions.

The two skills may be installed separately. Refer to sibling skills by name and keep relative links within each package. The existing site image tests exercise review failures. New tests cover the documentation contract and example without executing arbitrary Markdown or contacting providers.

## Section review

### 12-media-orchestration/build-breaking-rules.md

- Lines 1–14. Describe release scope in metadata. [Front matter](https://jekyllrb.com/docs/front-matter/)
- Lines 15–18. Locate sibling skill evidence and review boundaries. [Non-text content](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html)
- Lines 19–26. Join slot and subject review to approved sources and briefs. [Image generation](https://developers.openai.com/api/docs/guides/image-generation/) [Pricing](https://developers.openai.com/api/docs/pricing/)
- Lines 27–33. Count retries, reserve spend and record unresolved slots. [Rate limits](https://platform.openai.com/docs/guides/rate-limits) [Pricing](https://developers.openai.com/api/docs/pricing/)
- Lines 34–40. Inspect rendered variants and evaluate alternatives by purpose. [Playwright](https://playwright.dev/docs/api/class-page) [Image selection](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/img) [Alternative text](https://www.w3.org/WAI/tutorials/images/decision-tree/)
- Lines 41–45. Verify crops, grid proportions and identity. [Sharp](https://sharp.pixelplumbing.com/api-resize/) [Aspect ratio](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/aspect-ratio)
- Lines 46–51. Check article media, generated cards and social metadata. [Satori](https://github.com/vercel/satori) [Open Graph](https://ogp.me/)
- Lines 52–58. Revalidate rights, derivative bytes and placement changes. [Attribution](https://creativecommons.org/licenses/by/4.0/) [R2](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/) [HTTP caching](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching)
- Lines 59–64. Measure selected images and review SVG output. [LCP](https://web.dev/articles/optimize-lcp) [Image selection](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/img) [SVGO](https://svgo.dev/docs/migrations/migration-from-v3-to-v4/)
- Lines 65–73. Preserve approved artwork and accessible labels across brand roles. [Ideogram](https://developer.ideogram.ai/) [Images of text](https://www.w3.org/WAI/WCAG22/Understanding/images-of-text.html) [Safe zone](https://web.dev/articles/maskable-icon)
- Lines 74–77. Plan accessible editorial artifacts from verified inputs. [Accessible media](https://www.w3.org/WAI/media/av/) [Complex images](https://www.w3.org/WAI/tutorials/images/complex/)
- Lines 78–84. Separate episode discovery from publication and verify enclosure and cover details. [Podcast Index](https://podcastindex-org.github.io/docs-api/) [RSS](https://www.rssboard.org/rss-specification) [Apple RSS](https://podcasters.apple.com/support/823-podcast-requirements) [Show art](https://podcasters.apple.com/support/5514-show-cover-template)
- Lines 85–89. Keep data available outside the chart. [Complex images](https://www.w3.org/WAI/tutorials/images/complex/) [Non-text content](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html)
- Lines 90–96. Check player behavior, metadata, descriptions and motion controls. [Stream](https://developers.cloudflare.com/stream/viewing-videos/using-the-stream-player/) [Video metadata](https://developers.google.com/search/docs/appearance/structured-data/video) [Accessible media](https://www.w3.org/WAI/media/av/) [Pause controls](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)
- Lines 97–101. Use approved map modes and accurate public location information. [Maps Embed](https://developers.google.com/maps/documentation/embed/embedding-map) [Key restrictions](https://developers.google.com/maps/api-security-best-practices) [Local business](https://developers.google.com/search/docs/appearance/structured-data/local-business)

### 15-site-generation/media-acquisition.md

- Lines 1–6. Identify the acquisition procedure and its scope. [Front matter](https://jekyllrb.com/docs/front-matter/)
- Lines 7–10. Separate public derivatives from private inputs. [Data minimization](https://www.w3.org/TR/privacy-principles/)
- Lines 11–16. Reconcile source and placement records before dispatch. [Image indexing](https://developers.google.com/search/docs/appearance/google-images) [Image selection](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/img)
- Lines 17–44. Keep the planned slot parseable and distinguish input from final delivery dimensions. [JSON](https://www.rfc-editor.org/rfc/rfc8259) [Image generation](https://developers.openai.com/api/docs/guides/image-generation/)
- Lines 45–52. Inspect source variants and preserve interactive group context. [Playwright](https://playwright.dev/docs/api/class-page) [Carousels](https://www.w3.org/WAI/tutorials/carousels/) [WordPress media](https://developer.wordpress.org/rest-api/reference/media/)
- Lines 53–60. Replace mandatory paid fan-out and blanket license claims with item checks. [Custom Search](https://developers.google.com/custom-search/v1/overview) [Commons](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia) [ShareAlike](https://creativecommons.org/licenses/by-sa/4.0/)
- Lines 61–66. Restrict location imagery to permitted display and storage. [Place photos](https://developers.google.com/maps/documentation/places/web-service/place-photos) [Places policies](https://developers.google.com/maps/documentation/places/web-service/policies) [Street View](https://developers.google.com/maps/documentation/streetview/policies) [Coverage](https://developers.google.com/maps/documentation/streetview/metadata)
- Lines 67–76. Check model availability, rates and retry boundaries before acquisition. [Image generation](https://developers.openai.com/api/docs/guides/image-generation/) [Pricing](https://developers.openai.com/api/docs/pricing/) [Rate limits](https://platform.openai.com/docs/guides/rate-limits)
- Lines 77–82. Preserve document evidence and keyboard access to verified timeline details. [DigitalDocument](https://schema.org/DigitalDocument) [Disclosure](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/) [Non-text content](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html)
- Lines 83–91. Stage approved bytes before build and revalidate cached responses. [Vite assets](https://vite.dev/guide/assets) [R2](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/) [HTTP caching](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching) [Node hashing](https://nodejs.org/api/crypto.html)
- Lines 92–97. Reconcile local import limits, byte identity and responsive article images. [Node hashing](https://nodejs.org/api/crypto.html) [Sharp](https://sharp.pixelplumbing.com/api-resize/) [Image indexing](https://developers.google.com/search/docs/appearance/google-images)
- Lines 98–103. Preserve approved logos and inspect crops. [Images of text](https://www.w3.org/WAI/WCAG22/Understanding/images-of-text.html) [Sharp](https://sharp.pixelplumbing.com/api-resize/)
- Lines 104–109. Check icon resources and installed maskable crops. [Manifest](https://www.w3.org/TR/appmanifest/) [Safe zone](https://web.dev/articles/maskable-icon)
- Lines 110–115. Confirm embed suitability and accessible playback. [YouTube](https://developers.google.com/youtube/v3/docs/search/list) [Veo](https://ai.google.dev/gemini-api/docs/video) [Video playback](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/video) [Accessible media](https://www.w3.org/WAI/media/av/)
- Lines 116–121. Verify actual media selection and route previews against supplied budgets. [Image selection](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/img) [LCP](https://web.dev/articles/optimize-lcp) [Open Graph](https://ogp.me/)

### tests/media-gates.test.mjs

- Lines 1–10. Load local files relative to the test module. [Node file system](https://nodejs.org/api/fs.html) [File URLs](https://nodejs.org/api/url.html)
- Lines 11–25. Check the unresolved JSON slot, aspect and brief. [JSON](https://www.rfc-editor.org/rfc/rfc8259) [Assertions](https://nodejs.org/api/assert.html)
- Lines 26–36. Exercise shared threshold and failure instructions. [Node test runner](https://nodejs.org/api/test.html) [Assertions](https://nodejs.org/api/assert.html)
- Lines 37–48. Check local guide and validator references. [Node file system](https://nodejs.org/api/fs.html) [File URLs](https://nodejs.org/api/url.html)

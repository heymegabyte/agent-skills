## Decision

Confidence 0.96 for the local example checks. The guide now separates actual route, source and identity evidence from project-specific thresholds. Archive imports preserve the approved site purpose. Numeric counts cannot prove identity or completeness.

The reviewed deployment examples remain acceptance criteria. No production database, account, donation, website or external publication was changed. The release owner must still verify the consuming implementation.

### 15-site-generation/build-breaking-rules.md

- Lines 1–25. Gate the inventory by authorization before enumeration. [Crawler scope and access limits](https://www.rfc-editor.org/rfc/rfc9309.html) and [WCAG 2.2](https://www.w3.org/TR/WCAG22/).
- Lines 26–68. Verify identity separately from file discovery and preserve accessible labels. [Functional logos](https://www.w3.org/WAI/tutorials/images/functional/).
- Lines 69–101. Reconcile every retained, relocated, merged or removed route against the old host. [URL inventory](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes).
- Lines 102–133. Retain media metadata, playback controls and fallback content. [Video alternatives](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/video).
- Lines 134–137. Traverse authorized detail links and report blocked pages. [Crawler directives](https://www.rfc-editor.org/rfc/rfc9309.html).
- Lines 138–149. Match the viewport and revision when reviewing visual changes. [Screenshot comparison](https://playwright.dev/docs/test-snapshots).
- Lines 150–153. Attach a specific issue and observation to each revision. [Evaluation criteria](https://developers.openai.com/api/docs/guides/evaluation-best-practices/).
- Lines 154–157. Keep factual claims and quotations intact during copy edits. [Helpful content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content).
- Lines 158–175. Compare OCR output with the rendered page before reusing facts. [PDF text extraction](https://www.w3.org/WAI/WCAG22/Techniques/pdf/PDF7).
- Lines 176–198. Keep the real value available when animation never starts. [Visibility observers](https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API).
- Lines 199–218. Apply moves on the serving host and verify the final destination. [Static asset redirects](https://developers.cloudflare.com/workers/static-assets/redirects/).
- Lines 219–238. Compare exact post identities across the crawlable archive. [Pagination](https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading).
- Lines 239–266. Distinguish single payments from recurring invoices and deduplicate deliveries. [Stripe fulfillment](https://docs.stripe.com/checkout/fulfillment).
- Lines 267–293. Preserve author order and verify the work against the primary record. [Publication metadata](https://www.crossref.org/documentation/retrieve-metadata/rest-api/rest-api-filters/).
- Lines 294–323. Prefer a verified direct identifier and preserve useful original material. [DOI display](https://www.crossref.org/display-guidelines/).
- Lines 324–343. A post archive alone cannot authorize repurposing a service homepage. [Article data](https://developers.google.com/search/docs/appearance/structured-data/article).
- Lines 344–366. Compare each approved identity and channel instead of a count threshold. [Contact channels](https://schema.org/ContactPoint).
- Lines 367–399. Retain verified names and link approved portraits only. [Profile pages](https://developers.google.com/search/docs/appearance/structured-data/profile-page).
- Lines 400–427. Use the null result and preserve status even during fallback failure. [R2 missing objects](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/) and [HTTP status codes](https://www.rfc-editor.org/rfc/rfc9110.html).
- Lines 428–448. Keep service steps in the same meaningful reading order across layouts. [Ordered content](https://www.w3.org/WAI/tutorials/page-structure/content/).
- Lines 449–467. Check a completed anniversary before reporting an exact age. [Founding date](https://schema.org/foundingDate).
- Lines 468–495. Keep testimonials paused until requested and support keyboard interaction. [Carousel pattern](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/).
- Lines 496–522. Resolve stable identities across cards and bylines. [Person vocabulary](https://schema.org/Person).
- Lines 523–529. Exclude unsupported scores and self-serving review claims. [Review guidance](https://developers.google.com/search/docs/appearance/structured-data/review-snippet).
- Lines 530–536. Match published answers with visible questions only. [FAQ vocabulary](https://schema.org/FAQPage).
- Lines 537–582. Exercise the color sample through the actual brand validator. [JSON grammar](https://www.rfc-editor.org/rfc/rfc8259.html).
- Lines 583–616. Check repeated headings and direct navigation without scripts. [Fragment identifiers](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/id).
- Lines 617–651. Keep the stricter local logotype target separate from WCAG scope. [Contrast definition](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).
- Lines 652–703. Count only completed releases and permit exhausted queues. [D1 transactions](https://developers.cloudflare.com/d1/worker-api/d1-database/).
- Lines 704–733. Cite the original work separately from editorial commentary. [Structured data policies](https://developers.google.com/search/docs/appearance/structured-data/sd-policies).
- Lines 734–759. Verify a work independently before embedding its associated video. [YouTube search filters](https://developers.google.com/youtube/v3/docs/search/list).
- Lines 760–792. Keep identity checks independent of bot verification and reserve spend atomically. [Turnstile validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/) and [KV consistency](https://developers.cloudflare.com/kv/concepts/how-kv-works/).
- Lines 793–818. Measure concrete review outcomes separately from stylistic preferences. [Evaluation methods](https://developers.openai.com/api/docs/guides/evaluation-best-practices/).
- Lines 819–864. Use durable IDs, unique attribution and nonnegative credit balances. [SQLite constraints](https://www.sqlite.org/lang_createtable.html).
- Lines 865–900. Check keyboard entry, dismissal and focus restoration twice. [Dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/).
- Lines 901–935. Terminate each event with a blank line and remove owner-only state. [Event stream framing](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events).
- Lines 936–956. Label scrubbers, limit eager loading and preserve text alternatives. [Range controls](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/range).
- Lines 957–986. Retain an accessible script for approved narration. [Accessible transcripts](https://www.w3.org/WAI/media/av/transcripts/).
- Lines 987–1020. Handle missing file support, cancellation and explicit activation. [Web Share](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share).
- Lines 1021–1044. Keep sensitive owner operations outside a read-only inspector. [Authorization checks](https://clerk.com/docs/guides/secure/authorization-checks).
- Lines 1045–1076. Publish aggregate measurements with explicit durations and units. [Server timing](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Server-Timing).
- Lines 1077–1100. Preserve mute controls, activation and reduced-motion alternatives. [Web Audio](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices).
- Lines 1101–1134. Check approval before publishing biography, media or contact channels. [Profile representation](https://developers.google.com/search/docs/appearance/structured-data/profile-page).
- Lines 1135–1168. Choose a trusted release before generation and freeze its identity. [Version immutability](https://semver.org/).
- Lines 1169–1189. Apply shared brand tokens and inspect resolved values. [CSS variables](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties).
- Lines 1190–1223. Use the selected release schema and label schematic type examples. [Zod validation](https://zod.dev/basics).
- Lines 1224–1241. Hash all relevant inputs and compare exact invalidation sets. [Canonical JSON](https://www.rfc-editor.org/rfc/rfc8785.html).
- Lines 1242–1258. Separate owner consent from release availability. [Semantic releases](https://semver.org/).
- Lines 1259–1275. Do not make validated output depend on a cache hit. [Prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching/).
- Lines 1276–1297. Review reusable proposals before publishing externally. [GitHub issues](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-an-issue).
- Lines 1298–1313. Bound preloads by release and verify content before use. [R2 consistency](https://developers.cloudflare.com/r2/reference/consistency/).
- Lines 1314–1342. Provide pause and static fallback behavior. [Moving content](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html).
- Lines 1343–1360. Keep sections visible when the animation timeline is unsupported. [Scroll animations](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll-driven_animations).
- Lines 1361–1382. Check the unitless ratio and verify text overrides remain readable. [Text spacing](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html).
- Lines 1383–1398. Verify final theme rendering with fallback colors. [Adaptive colors](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/light-dark).
- Lines 1399–1415. Retain the native cursor and stop decorative tracking when requested. [Reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion).
- Lines 1416–1432. Verify opt-in and blocked storage with sound initially off. [Playback activation](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay).
- Lines 1433–1447. Separate advisory craft counts from material defects. [Evaluation design](https://developers.openai.com/api/docs/guides/evaluation-best-practices/).
- Lines 1448–1469. Keep error pages truthful even during storage failure. [HTTP semantics](https://www.rfc-editor.org/rfc/rfc9110.html).
- Lines 1470–1485. Provide a reachable alternative and avoid stealing keystrokes. [Character shortcuts](https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts.html).
- Lines 1486–1502. Set recording dimensions and await finalization before transcoding. [Playwright recording](https://playwright.dev/docs/videos).
- Lines 1503–1518. Keep owner greetings out of public responses and shared caches. [Cache control](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control).
- Lines 1519–1534. Handle denial, reset and repeat visits without changing core navigation. [Browser storage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage).
- Lines 1535–1550. Bound parallel dispatch and check cancellation and retries. [Rate limiting](https://developers.openai.com/api/docs/guides/rate-limits/).
- Lines 1551–1566. Measure supported usage and verify behavior on cache misses. [Provider cache controls](https://platform.claude.com/docs/en/build-with-claude/prompt-caching).
- Lines 1567–1583. Reject truncated, refused and factually invalid slots before persistence. [Structured output](https://developers.openai.com/api/docs/guides/structured-outputs/) and [Anthropic output formats](https://platform.claude.com/docs/en/build-with-claude/structured-outputs).
- Lines 1584–1597. Bind critique receipts to exact revisions and retain unresolved issues. [Evaluation practice](https://developers.openai.com/api/docs/guides/evaluation-best-practices/).

### tests/site-build-rules.test.mjs

- Lines 1–38. Parse the example and run the validator against matching and mismatched theme colors. [Node test runner](https://nodejs.org/api/test.html).
- Lines 39–59. Run the migration in [SQLite](https://nodejs.org/api/sqlite.html). Exercise duplicate attribution, self-referral, missing sites and overdrawn credits.
- Lines 60–72. Verify a complete [SSE frame](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events) and the public payload keys. This static check excludes transport behavior.
- Lines 73–80. Guard [release pinning](https://semver.org/) and editorial scope against regression. Actual rollback still needs a consuming site test.

## Verification

All four new tests failed before the change. The four existing guidance checks and all four new cases pass locally. SQLite checks only the illustrative migration. A D1 rollout still requires a schema comparison and a tested migration plan.

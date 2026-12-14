# Partitioned sitemap evidence

The prior example added incompatible columns, paged with offsets, accumulated every row and advertised unimplemented files. The release recipe uses a frozen revision, a unique path cursor, byte and entry limits and an awaited writer. The final index is written last. It can be promoted after independent verification.

The two commands now share a streaming reader for one URL set or a one-level index. Child filenames follow the documented local profile. The legacy local inventory still merges aliases within a single root URL set. The static gate and indexed inventories reject duplicate canonical paths. Static verification checks built files, while the deployment inventory checks declarations and redirect responses.

The tests run the exact example against SQLite and a D1-shaped adapter. Simulated HTTP responses exercise missing children, duplicate paths and origin checks. No network, production storage or search submission is required.

## Section research

### 05-architecture-and-stack/dynamic-sitemap-from-d1.md

- Lines 1–9. Use a coherent release instead of rebuilding per request. [developers.google.com build-sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [developers.google.com large-sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/large-sitemaps).
- Lines 10–15. Check canonical locations, change dates and uncompressed limits. [www.sitemaps.org protocol](https://www.sitemaps.org/protocol.html), [developers.google.com build-sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [developers.google.com consolidate-duplicate-urls](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls), [developers.google.com sitemaps-lastmod-ping](https://developers.google.com/search/blog/2023/06/sitemaps-lastmod-ping).
- Lines 16–28. Create a separate release projection for verified paths. [sqlite.org lang_altertable](https://sqlite.org/lang_altertable.html), [sqlite.org stricttables](https://sqlite.org/stricttables.html), [sqlite.org lang_createtable](https://sqlite.org/lang_createtable.html).
- Lines 29–32. Read a finalized revision using its composite key. [developers.cloudflare.com use-indexes](https://developers.cloudflare.com/d1/best-practices/use-indexes/), [sqlite.org queryplanner](https://sqlite.org/queryplanner.html), [developers.cloudflare.com read-replication](https://developers.cloudflare.com/d1/best-practices/read-replication/).
- Lines 33–45. Establish release, origin and budget inputs. [developers.cloudflare.com workers-api-reference](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/), [developer.mozilla.org encode](https://developer.mozilla.org/en-US/docs/Web/API/TextEncoder/encode), [www.sitemaps.org protocol](https://www.sitemaps.org/protocol.html).
- Lines 46–63. Write individually named child files and wait for completion. [www.w3.org xml](https://www.w3.org/TR/xml/), [developers.google.com large-sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/large-sitemaps), [developers.cloudflare.com consistency](https://developers.cloudflare.com/r2/reference/consistency/).
- Lines 64–70. Use ordered keyset reads within the revision. [developers.cloudflare.com prepared-statements](https://developers.cloudflare.com/d1/worker-api/prepared-statements/), [sqlite.org rowvalue](https://sqlite.org/rowvalue.html).
- Lines 71–78. Validate canonical paths and optional timestamps before encoding. [nodejs.org url](https://nodejs.org/api/url.html), [www.w3.org NOTE-datetime](https://www.w3.org/TR/NOTE-datetime), [www.w3.org xml](https://www.w3.org/TR/xml/).
- Lines 79–93. Split before crossing child limits and publish the index last. [www.sitemaps.org protocol](https://www.sitemaps.org/protocol.html), [developer.mozilla.org encode](https://developer.mozilla.org/en-US/docs/Web/API/TextEncoder/encode), [developers.google.com large-sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/large-sitemaps).
- Lines 94–97. Budget for query count and release process memory. [developers.cloudflare.com limits](https://developers.cloudflare.com/workers/platform/limits/), [developers.cloudflare.com limits](https://developers.cloudflare.com/d1/platform/limits/).
- Lines 98–101. Serve real XML with predictable routing and status. [developers.cloudflare.com routes](https://developers.cloudflare.com/workers/configuration/routing/routes/), [developers.cloudflare.com worker-script](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/), [www.rfc-editor.org rfc9110](https://www.rfc-editor.org/rfc/rfc9110.html).
- Lines 102–105. Distinguish local cache eviction, distributed purges and encoding. [developers.cloudflare.com cache](https://developers.cloudflare.com/workers/runtime-apis/cache/), [developers.cloudflare.com purge-by-single-file](https://developers.cloudflare.com/cache/how-to/purge-cache/purge-by-single-file/), [developers.cloudflare.com compression](https://developers.cloudflare.com/speed/optimization/content/compression/).
- Lines 106–112. Advertise the index and verify release coverage independently. [developers.google.com create-robots-txt](https://developers.google.com/search/docs/crawling-indexing/robots/create-robots-txt), [developers.google.com sitemaps-lastmod-ping](https://developers.google.com/search/blog/2023/06/sitemaps-lastmod-ping), [developers.google.com build-sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [developers.google.com large-sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/large-sitemaps).

### 15-site-generation/_sitemap.mjs

- Lines 1–5. Share an XML parser between the inventory and static commands. [github.com saxes](https://github.com/lddubeau/saxes), [nodejs.org stream](https://nodejs.org/api/stream.html).
- Lines 6–19. Validate actual calendar dates and enforce per-file limits. [www.w3.org NOTE-datetime](https://www.w3.org/TR/NOTE-datetime), [developer.mozilla.org parse](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse), [www.sitemaps.org protocol](https://www.sitemaps.org/protocol.html).
- Lines 20–33. Read regular files in the selected release directory. [nodejs.org fs](https://nodejs.org/api/fs.html), [nodejs.org path](https://nodejs.org/api/path.html).
- Lines 34–43. Check complete HTTP locations and one origin. [nodejs.org url](https://nodejs.org/api/url.html), [www.sitemaps.org protocol](https://www.sitemaps.org/protocol.html).
- Lines 44–60. Reject duplicate children and repeated canonical paths across files. [developers.google.com large-sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/large-sitemaps), [developers.google.com consolidate-duplicate-urls](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).
- Lines 61–79. Distinguish the root index from URL sets and foreign namespaces. [github.com saxes](https://github.com/lddubeau/saxes), [www.w3.org xml-names](https://www.w3.org/TR/xml-names/), [www.w3.org xml](https://www.w3.org/TR/xml/).
- Lines 80–97. Track entry boundaries, location fields and split text events. [www.sitemaps.org protocol](https://www.sitemaps.org/protocol.html), [github.com saxes](https://github.com/lddubeau/saxes).
- Lines 98–112. Require exactly one location and at most one valid modification date. [www.w3.org NOTE-datetime](https://www.w3.org/TR/NOTE-datetime), [www.w3.org xml](https://www.w3.org/TR/xml/).
- Lines 113–126. Decode chunks strictly and inspect child files sequentially. [developer.mozilla.org fatal](https://developer.mozilla.org/en-US/docs/Web/API/TextDecoder/fatal), [nodejs.org stream](https://nodejs.org/api/stream.html), [nodejs.org webstreams](https://nodejs.org/api/webstreams.html).

### 15-site-generation/validate-page-count.mjs

- Lines 1–15. Separate static evidence and inventory inputs. [nodejs.org process](https://nodejs.org/api/process.html), [nodejs.org path](https://nodejs.org/api/path.html).
- Lines 16–31. Distinguish source URL parsing and route identity. [nodejs.org url](https://nodejs.org/api/url.html), [developer.mozilla.org pathname](https://developer.mozilla.org/en-US/docs/Web/API/URL/pathname).
- Lines 32–50. Map actual file names to URL paths and exclude empty pages. [developer.mozilla.org encodeURI](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURI), [nodejs.org fs](https://nodejs.org/api/fs.html).
- Lines 51–72. Read historical source inventories in several supported shapes. [developer.mozilla.org parse](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse), [nodejs.org url](https://nodejs.org/api/url.html).
- Lines 73–96. Check classifications and the dependent command result. [nodejs.org fs](https://nodejs.org/api/fs.html), [nodejs.org child_process](https://nodejs.org/api/child_process.html).
- Lines 97–110. Select a real output directory and require a homepage. [nodejs.org process](https://nodejs.org/api/process.html), [nodejs.org fs](https://nodejs.org/api/fs.html).
- Lines 111–117. Check all discovered sitemap paths against built pages. [developers.google.com build-sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [developers.google.com javascript-seo-basics](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics).
- Lines 118–136. Preserve classification and legacy landing requirements. [developers.google.com links-crawlable](https://developers.google.com/search/docs/crawling-indexing/links-crawlable), [developers.google.com consolidate-duplicate-urls](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).
- Lines 137–150. Return distinct invalid-input and coverage failure statuses. [nodejs.org process](https://nodejs.org/api/process.html).

### 15-site-generation/validate-page-set-completeness.mjs

- Lines 1–17. Distinguish declarations from page availability. [developers.google.com build-sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [www.rfc-editor.org rfc9110](https://www.rfc-editor.org/rfc/rfc9110.html).
- Lines 18–45. Keep project floors and legacy aliases local to the release policy. [developers.google.com creating-helpful-content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content), [developers.google.com consolidate-duplicate-urls](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).
- Lines 46–64. Parse source locations and normalize paths. [nodejs.org url](https://nodejs.org/api/url.html), [developer.mozilla.org pathname](https://developer.mozilla.org/en-US/docs/Web/API/URL/pathname).
- Lines 65–95. Check the English-default locale plan and canonical language aliases. [developer.mozilla.org getCanonicalLocales](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/getCanonicalLocales), [developers.google.com localized-versions](https://developers.google.com/search/docs/specialty/international/localized-versions).
- Lines 96–121. Associate translated counterparts with their source paths. [developers.google.com localized-versions](https://developers.google.com/search/docs/specialty/international/localized-versions), [developer.mozilla.org pathname](https://developer.mozilla.org/en-US/docs/Web/API/URL/pathname).
- Lines 122–145. Select inputs and reject unknown organization profiles. [nodejs.org util](https://nodejs.org/api/util.html), [developer.mozilla.org parse](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse).
- Lines 146–177. Separate planned, retained and retired paths. [developers.google.com 301-redirects](https://developers.google.com/search/docs/crawling-indexing/301-redirects), [developers.google.com consolidate-duplicate-urls](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).
- Lines 178–194. Merge real file paths and the local sitemap inventory. [nodejs.org fs](https://nodejs.org/api/fs.html), [developer.mozilla.org encodeURI](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURI), [developers.google.com build-sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap).
- Lines 195–226. Compare required paths and classify default-language gaps. [developers.google.com localized-versions](https://developers.google.com/search/docs/specialty/international/localized-versions), [developers.google.com links-crawlable](https://developers.google.com/search/docs/crawling-indexing/links-crawlable).
- Lines 227–253. Verify named counterparts and translation collisions. [developers.google.com localized-versions](https://developers.google.com/search/docs/specialty/international/localized-versions), [developers.google.com consolidate-duplicate-urls](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).
- Lines 254–275. Separate observed evidence and unresolved findings. [developer.mozilla.org parse](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse), [nodejs.org process](https://nodejs.org/api/process.html).
- Lines 276–303. Read each index child under the same request and status policy. [developer.mozilla.org Using_Fetch](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch), [nodejs.org webstreams](https://nodejs.org/api/webstreams.html), [developer.mozilla.org timeout_static](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static).
- Lines 304–318. Verify retired paths independently and write the report. [developers.google.com 301-redirects](https://developers.google.com/search/docs/crawling-indexing/301-redirects), [www.rfc-editor.org rfc9110](https://www.rfc-editor.org/rfc/rfc9110.html).
- Lines 319–334. Keep discovery failures visible to the caller. [nodejs.org process](https://nodejs.org/api/process.html).

### 15-site-generation/page-set-expansion.md

- Lines 137–145. Document supported index layout and the limit of static evidence. [developers.google.com build-sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [developers.google.com large-sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/large-sitemaps), [developers.google.com javascript-seo-basics](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics).

### tests/sitemap-index.test.mjs

- Lines 1–25. Prepare distinct URL sets and index entries. [www.sitemaps.org protocol](https://www.sitemaps.org/protocol.html), [nodejs.org test](https://nodejs.org/api/test.html).
- Lines 26–59. Run both commands with isolated files and synthetic responses. [nodejs.org child_process](https://nodejs.org/api/child_process.html), [nodejs.org fs](https://nodejs.org/api/fs.html), [developer.mozilla.org Using_Fetch](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch).
- Lines 60–81. Reject absent, linked, duplicated and nested child documents. [nodejs.org fs](https://nodejs.org/api/fs.html), [developers.google.com large-sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/large-sitemaps).
- Lines 82–104. Reject response failures, repeated children and mixed origins. [www.rfc-editor.org rfc9110](https://www.rfc-editor.org/rfc/rfc9110.html), [developers.google.com large-sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/large-sitemaps).
- Lines 105–153. Execute the release example and check escaped content and dates. [nodejs.org sqlite](https://nodejs.org/api/sqlite.html), [www.w3.org xml](https://www.w3.org/TR/xml/), [www.w3.org NOTE-datetime](https://www.w3.org/TR/NOTE-datetime).
- Lines 154–190. Exercise more than two database pages and force byte splits. [sqlite.org rowvalue](https://sqlite.org/rowvalue.html), [developers.cloudflare.com prepared-statements](https://developers.cloudflare.com/d1/worker-api/prepared-statements/), [developer.mozilla.org encode](https://developer.mozilla.org/en-US/docs/Web/API/TextEncoder/encode).
- Lines 191–213. Verify that child write failures prevent index publication. [nodejs.org assert](https://nodejs.org/api/assert.html), [developers.cloudflare.com consistency](https://developers.cloudflare.com/r2/reference/consistency/).
- Lines 214–245. Check multi-byte sequences, over-limit documents and malformed UTF-8. [developer.mozilla.org fatal](https://developer.mozilla.org/en-US/docs/Web/API/TextDecoder/fatal), [www.sitemaps.org protocol](https://www.sitemaps.org/protocol.html), [nodejs.org buffer](https://nodejs.org/api/buffer.html).

### package.json

- Lines 61–61. Register all five regression suites with the catalog checks. [docs.npmjs.com package-json](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/), [nodejs.org test](https://nodejs.org/api/test.html).

### bin/check-package-closure.mjs

- Lines 91–128. Compare the two recipes and their companion reader with archived bytes. [docs.npmjs.com npm-pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/), [nodejs.org buffer](https://nodejs.org/api/buffer.html).

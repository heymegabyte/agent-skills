# Route inventory design

## Decisions

Use the existing additive floor from the quality gates. Combine explicit paths from the research pipeline by set union.
Use path identity within a site. English stays unprefixed and each locale owns one complete path segment.
Keep numeric placeholders for unspecified slots and expose concrete missing paths separately.
A sitemap inventory provides route declarations. HTTP availability, translated content, canonical links and redirect destinations still need independent verification.

## Review evidence

### 15-site-generation/validate-page-set-completeness.mjs

- Lines 1–16. The CLI inventories published paths and distinguishes declarations from page verification under [sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap).
- Lines 17–45. Floors and retired slugs come from the repository quality gates and source-site policy. Organization aliases preserve the pipeline vocabulary. [Set semantics](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set) determine distinct counts.
- Lines 46–64. Use [URL pathname](https://nodejs.org/api/url.html#urlpathname) and collapse [static HTML aliases](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/) while keeping original redirect paths.
- Lines 65–88. The research pipeline requests a [language mirror](https://developers.google.com/search/docs/specialty/international/localized-versions) only for full route translations. An empty locale list retains English alone.
- Lines 89–97. Validate [language identifiers](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/getCanonicalLocales) and preserve first-declared route casing.
- Lines 98–121. Support [language alternatives](https://developers.google.com/search/docs/specialty/international/localized-versions) in `_locales.json` using `hreflang_pairs: [{en: '/contact', es: '/es/contacto'}]`. Otherwise prefix the original path.
- Lines 122–148. [Strict argument parsing](https://nodejs.org/api/util.html#utilparseargsconfig) catches absent option values. Use the explicit organization, then the research plan or category and finally the existing local fallback.
- Lines 149–177. The research pipeline supplies canonical floor paths and jewel briefs. Combine them with retained paths using [distinct sets](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 178–204. Use [namespace-aware XML events](https://github.com/lddubeau/saxes) to isolate direct URL entries. Sitemap indexes and doctypes fail explicitly.
- Lines 205–222. Decode text and CDATA, enforce one page location and the [sitemap host rule](https://www.sitemaps.org/protocol.html). The deployment check additionally requires the supplied origin.
- Lines 223–239. Use [directory entry types](https://nodejs.org/api/fs.html#class-fsdirent) to skip linked directories and count regular HTML files. Exclude the 404 fallback.
- Lines 240–255. Fill unspecified numeric slots after deduplicating planned paths. Maintain one root per [language version](https://developers.google.com/search/docs/specialty/international/localized-versions).
- Lines 256–269. Reject English prefixes and partition by first segment before counting [distinct](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set) non-retained English pages.
- Lines 270–298. Check concrete and discovered paths against every [localized version](https://developers.google.com/search/docs/specialty/international/localized-versions) and retain gap markers.
- Lines 299–320. Preserve the JSON contract and include failed checks alongside [distinct route counts](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 321–343. Bound requests with [abort timeouts](https://nodejs.org/api/globals.html#static-method-abortsignaltimeoutdelay) and distinguish [HTTP failures](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch) from valid inventories.
- Lines 344–357. Check original retirement paths for the house requirement of [301 and Location](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.4.2). Record network failures.
- Lines 358–373. Save the report and set [process exit status](https://nodejs.org/api/process.html#processexitcode) while allowing diagnostic output to drain.

### tests/page-set.test.mjs

- Lines 1–31. Define a fixture at the portfolio floor and create [sitemap entries](https://www.sitemaps.org/protocol.html) on a reserved example domain.
- Lines 32–67. Use [test cleanup](https://nodejs.org/api/test.html) and [bounded child processes](https://nodejs.org/api/child_process.html#child_processspawnsynccommand-args-options) with synthetic fetch responses.
- Lines 68–79. Check [HTML aliases](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/) and repeated source references.
- Lines 80–102. Displace a translated root and retained page, then compensate a short English set with surplus [translated paths](https://developers.google.com/search/docs/specialty/international/localized-versions).
- Lines 103–110. Verify [canonical locale identity](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/getCanonicalLocales) and a successful complete mirror.
- Lines 111–119. [Compare](https://nodejs.org/api/assert.html#assertdeepstrictequalactual-expected-message) concrete missing routes under overlapping plans.
- Lines 120–129. Exclude comments, media extensions and [linked folders](https://nodejs.org/api/fs.html#class-fsdirent) from evidence.
- Lines 130–143. Check namespaced page locations and [entity escaping](https://www.sitemaps.org/protocol.html).
- Lines 144–180. Contrast foreign origins, successful redirects, stale pages and [failed requests](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch).
- Lines 181–199. Check unlisted cruft and [invalid CLI arguments](https://nodejs.org/api/util.html#utilparseargsconfig) alongside malformed configuration.
- Lines 200–230. Preserve original aliases and check [redirect metadata](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.4.2) independently of page counts.
- Lines 231–239. Ensure retained [language variants](https://developers.google.com/search/docs/specialty/international/localized-versions) agree on one unprefixed route.
- Lines 240–249. Confirm the [English default](https://developers.google.com/search/docs/specialty/international/localized-versions) required by local policy even if the supplied locale list is empty.
- Lines 250–264. Check the research pipeline strategy for full translations and [alternate annotations](https://developers.google.com/search/docs/specialty/international/localized-versions).
- Lines 265–278. Verify lookup and collision rejection for [localized paths](https://developers.google.com/search/docs/specialty/international/localized-versions) in a template translation map.

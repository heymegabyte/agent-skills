# Verify font subsets before publication

The old ASCII recipe claimed broader coverage in CSS, cached changing files under permanent paths and treated package defaults as universal. This change binds emitted CSS and critical hints to the checked WOFF2 bytes.

## Section research

### 08-deploy-and-runtime-verification/font-subsetting.md

- Lines 1–16. Check source licensing and collect complete strings including marks and localized punctuation. [ofl](https://openfontlicense.org/ofl-faq/), [unicode](https://www.unicode.org/reports/tr29/), [normalize](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/normalize).
- Lines 17–25. Use strict missing-code-point handling and retain layout features. [subset](https://fonttools.readthedocs.io/en/latest/subset/index.html), [woff](https://fonttools.readthedocs.io/en/latest/ttLib/woff2.html).
- Lines 26–41. Reopen the output, read its best Unicode map and identify the bytes. [ttfont](https://fonttools.readthedocs.io/en/latest/ttLib/ttFont.html), [woff](https://fonttools.readthedocs.io/en/latest/ttLib/woff2.html), [crypto](https://nodejs.org/api/crypto.html).
- Lines 42–61. Bind a known family and weight to the checked artifact. Reject missing mappings. [fontface](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@font-face), [ttfont](https://fonttools.readthedocs.io/en/latest/ttLib/ttFont.html), [crypto](https://nodejs.org/api/crypto.html).
- Lines 62–82. Match CSS ranges and preloads to the fingerprinted object. Measure unique bytes. [ranges](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@font-face/unicode-range), [preload](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/rel/preload), [display](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@font-face/font-display), [cache](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control).
- Lines 83–99. Build the manifest, aggregate faces and match the final fetch mode. [preload](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/rel/preload), [cors](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS), [web](https://web.dev/articles/font-best-practices).
- Lines 100–111. Verify actual package scripts, formats, weights and Vite asset URLs. [static](https://fontsource.org/docs/getting-started/install), [fontsource](https://fontsource.org/docs/getting-started/variable), [presub](https://fontsource.org/docs/getting-started/subsets), [vite](https://vite.dev/guide/assets.html).
- Lines 112–121. Publish fingerprinted fonts before the new references. [cli](https://developers.cloudflare.com/r2/reference/wrangler-commands/), [cache](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control).
- Lines 122–140. Limit serving to recorded paths and check object size, cache policy and cross-origin behavior. [r2](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/), [cache](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control), [cors](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS).
- Lines 141–145. Inspect real requests, rendering and fallback behavior separately from the local byte limit. [timing](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceResourceTiming/encodedBodySize), [web](https://web.dev/articles/font-best-practices), [fontapi](https://developer.mozilla.org/en-US/docs/Web/API/FontFaceSet/check).

### tests/font-subsets.test.mjs

- Lines 1–26. Load the exact two JavaScript helpers with synthetic byte and map fixtures. [node](https://nodejs.org/api/test.html), [crypto](https://nodejs.org/api/crypto.html).
- Lines 27–38. Test accented text, supplementary characters, combining marks and stale evidence. [normalize](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/normalize), [unicode](https://www.unicode.org/reports/tr29/), [ranges](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@font-face/unicode-range).
- Lines 39–49. Verify critical hint coherence and new paths for changed bytes. [preload](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/rel/preload), [crypto](https://nodejs.org/api/crypto.html).
- Lines 50–58. Exercise the local 100,000-byte cap and deduplicate repeated URLs. [timing](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceResourceTiming/encodedBodySize), [web](https://web.dev/articles/font-best-practices).
- Lines 59–79. Check header and object handling for known, unknown, missing and inconsistent files. [r2](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/), [cache](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control).

## External boundary

A separate local build used FontTools 4.67.0 and the regular Latin source from @fontsource/sora 5.3.1 converted to TTF. The sample “Café — €0123456789” yielded 3,160 WOFF2 bytes. The missing emoji control failed as expected. These results apply only to this fixture. No live R2 writes, origin response checks or browser shaping review occurred.

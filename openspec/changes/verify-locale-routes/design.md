# Verify equivalent language routes

The old test inferred translation from character classes. A missing Spanish title could pass if the fallback contained punctuation. Check the reviewed title on the exact page and reject incomplete groups at build time.

## Review by section

### 06-build-and-slice-loop/internationalization.md

- Lines 1–18. Use the project eligibility rule and explicit locale-aware formatting. [census](https://api.census.gov/data/2023/acs/acs5/groups/B16001.html), [lang](https://www.w3.org/International/questions/qa-html-language-declarations), [format](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl), [money](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat), [time](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat).
- Lines 19–32. Use reviewed language and direction metadata per edition. [rtl](https://www.w3.org/International/questions/qa-html-dir), [lang](https://www.w3.org/International/questions/qa-html-language-declarations), [multi](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites).
- Lines 33–48. Canonicalize language tags, normalize a single segment and bind visible data to the canonical URL. [tags](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/getCanonicalLocales), [nfc](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/normalize), [url](https://developer.mozilla.org/en-US/docs/Web/API/URL), [language](https://schema.org/inLanguage).
- Lines 49–59. Reject missing equivalents and construct reciprocal alternates. [alternate](https://developers.google.com/search/docs/specialty/international/localized-versions), [multi](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites).
- Lines 60–64. Use stable paths, per-script direction and matching structured data. [alternate](https://developers.google.com/search/docs/specialty/international/localized-versions), [rtl](https://www.w3.org/International/questions/qa-html-dir), [css](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_logical_properties_and_values), [bdi](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/bdi), [language](https://schema.org/inLanguage).
- Lines 65–68. Keep explicit links discoverable with a current-page indication. [aria](https://www.w3.org/WAI/ARIA/apg/patterns/landmarks/examples/navigation.html), [current](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-current), [multi](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites).
- Lines 69–74. Account for cached misses and propagation across KV locations. [kv](https://developers.cloudflare.com/kv/concepts/how-kv-works/).
- Lines 75–95. Verify the exact role, title, URL and language metadata for each route. [locators](https://playwright.dev/docs/locators), [assertions](https://playwright.dev/docs/test-assertions), [lang](https://www.w3.org/International/questions/qa-html-language-declarations), [alternate](https://developers.google.com/search/docs/specialty/international/localized-versions).

### tests/locale-routes.test.mjs

- Lines 1–24. Check every canonical, alternate set and language value. [node](https://nodejs.org/api/test.html), [alternate](https://developers.google.com/search/docs/specialty/international/localized-versions), [language](https://schema.org/inLanguage).
- Lines 25–39. Reject missing translations and equivalent tag collisions. Check serialized slugs. [tags](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/getCanonicalLocales), [url](https://developer.mozilla.org/en-US/docs/Web/API/URL), [nfc](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/normalize).

### tests/locale-routes.runtime.mjs

- Lines 1–39. Use local responses for three languages and reject a wrong title and language. [route](https://playwright.dev/docs/network), [locators](https://playwright.dev/docs/locators), [focus](https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html).

## External boundary

Fixtures verify local HTML and exact metadata, without asserting translation quality, indexing or edge propagation.

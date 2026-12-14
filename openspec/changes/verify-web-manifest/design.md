# Verify the manifest and its references

The full local asset gate requires site.webmanifest. The PWA gate additionally inspects three screenshot paths, both form factors and icon dimensions. Use a consistent example across both checks. Preserve existing installation identity and assign offline recovery to the service worker guide.

## Section research

### 06-build-and-slice-loop/web-manifest-system.md

- Lines 1–15. Keep one manifest link and a durable app identity under the public root. [spec](https://www.w3.org/TR/appmanifest/), [id](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/id), [install](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable), [vite](https://vite.dev/guide/assets.html).
- Lines 16–34. Choose an in-scope launch URL and align language, theme and display with the product. [scope](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/scope), [spec](https://www.w3.org/TR/appmanifest/), [color](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/theme-color).
- Lines 35–43. Provide ordinary icons and dedicated maskable artwork. [icons](https://web.dev/articles/maskable-icon), [install](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable).
- Lines 44–53. Publish distinct install previews and ordinary route shortcuts. [rich](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/screenshots), [shot](https://web.dev/articles/web-apps/richer-install-ui), [shortcuts](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/shortcuts).
- Lines 54–58. Review masking, input handling, optional display behavior and actual companion apps. [icons](https://web.dev/articles/maskable-icon), [share](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/share_target), [overlay](https://developer.mozilla.org/en-US/docs/Web/API/Window_Controls_Overlay_API), [spec](https://www.w3.org/TR/appmanifest/).
- Lines 59–64. Preserve original viewport proportions and compare decoded pixels with metadata. [play](https://playwright.dev/docs/screenshots), [shot](https://web.dev/articles/web-apps/richer-install-ui), [image](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/decode).
- Lines 65–82. Consolidate the head fragment with the existing application metadata. [head](https://html.spec.whatwg.org/multipage/links.html), [meta](https://developers.google.com/search/docs/crawling-indexing/special-tags), [apple](https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/ConfiguringWebApplications/ConfiguringWebApplications.html), [color](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/theme-color).
- Lines 83–86. Use meaningful social, identity and structured metadata. [og](https://ogp.me/), [same](https://schema.org/sameAs), [schema](https://developers.google.com/search/docs/appearance/structured-data/sd-policies), [head](https://html.spec.whatwg.org/multipage/links.html).
- Lines 87–90. Separate product asset gates from discovery conventions and resource hints. [robots](https://developers.google.com/search/docs/crawling-indexing/robots/create-robots-txt), [map](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [contact](https://www.rfc-editor.org/rfc/rfc9116), [search](https://developer.mozilla.org/en-US/docs/Web/XML/Guides/OpenSearch), [preload](https://web.dev/articles/optimize-webfont-loading).
- Lines 91–111. Compare the served object against the approved JSON and require the project media type. [fetch](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch), [timeout](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static), [type](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest), [assert](https://nodejs.org/api/assert.html), [url](https://developer.mozilla.org/en-US/docs/Web/API/URL).
- Lines 112–115. Separate installation and update tests from the HTTP check. [debug](https://developer.chrome.com/docs/devtools/progressive-web-apps), [worker](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerContainer/register), [sw](https://web.dev/articles/service-worker-lifecycle), [update](https://developer.chrome.com/docs/workbox/handling-service-worker-updates).

### tests/web-manifest.test.mjs

- Lines 1–37. Extract the guide data and construct CRC-checked PNG fixtures in memory. [node](https://nodejs.org/api/test.html), [png](https://www.w3.org/TR/png-3/), [zlib](https://nodejs.org/api/zlib.html).
- Lines 38–70. Run the production static validator on a disposable build and verify a size mismatch fails. [spawn](https://nodejs.org/api/child_process.html), [node](https://nodejs.org/api/test.html), [image](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/decode).
- Lines 71–90. Test the root identity, dedicated maskable path and ratios within each screenshot group. [id](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/id), [icons](https://web.dev/articles/maskable-icon), [shot](https://web.dev/articles/web-apps/richer-install-ui).
- Lines 91–110. Exercise the exact readback code with synthetic response types, statuses and content. [assert](https://nodejs.org/api/assert.html), [fetch](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch), [timeout](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static).

## External boundary

The PNG fixtures exercise dimensions and structure. They do not validate branded artwork. Real-device installation, updates, screenshot review and hosted delivery remain separate release checks.

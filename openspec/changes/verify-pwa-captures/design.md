# Capture real installation previews

The two-file gate disagreed with the shipped validator. The previous guide also depended on a removed Lighthouse category.

## Section research

### 06-build-and-slice-loop/pwa-kit.md

- Lines 1–16. Keep identity, scope, appearance and icons compatible across the site. [id](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/id), [spec](https://www.w3.org/TR/appmanifest/), [manifest](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest), [theme](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/theme-color), [icon](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/icons).
- Lines 17–39. Capture actual pages in independent contexts with explicit viewport and response checks. [screens](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/screenshots), [rich](https://developer.chrome.com/blog/richer-pwa-installation), [shot](https://playwright.dev/docs/screenshots), [context](https://playwright.dev/docs/api/class-browsercontext), [page](https://playwright.dev/docs/api/class-page).
- Lines 40–61. Wait for fonts, check PNG dimensions and compare with the published manifest. [fonts](https://developer.mozilla.org/en-US/docs/Web/API/FontFaceSet/ready), [png](https://www.w3.org/TR/png-3/), [screens](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/screenshots).
- Lines 62–71. Separate public fallback and waiting updates from connected behavior. [waiting](https://web.dev/articles/service-worker-lifecycle), [fallback](https://web.dev/articles/offline-fallback-page), [cache](https://developer.mozilla.org/en-US/docs/Web/API/Cache).
- Lines 72–83. Verify on real browsers and remove obsolete score requirements. [install](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable), [audit](https://github.com/GoogleChrome/lighthouse/releases/tag/v12.0.0), [navigate](https://playwright.dev/docs/service-workers).

### tests/pwa-captures.test.mjs

- Lines 1–51. Compare all three returned records and reject redirected results. [node](https://nodejs.org/api/test.html), [screens](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/screenshots), [page](https://playwright.dev/docs/api/class-page).

### package.json

- Lines 61–61. Include the regression and guide checks in the catalog. [node](https://nodejs.org/api/test.html).

### bin/check-package-closure.mjs

- Lines 91–99. Require the published examples and supporting validator modules. [pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/).

## External boundary

Synthetic Chromium captures exercise the preview pipeline. They cannot establish platform install behavior or artwork quality.

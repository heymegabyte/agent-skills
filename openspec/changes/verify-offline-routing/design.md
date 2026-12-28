# Limit offline behavior to approved pages

The kit cached all API responses and skipped waiting. The validator accepted fragment-only recovery links.

## Section research

### 08-deploy-and-runtime-verification/service-worker.md

- Lines 1–18. Keep a single root worker and render a standalone fallback. [vite](https://vite-pwa-org.netlify.app/guide/inject-manifest), [ssg](https://react.dev/reference/react-dom/server/renderToStaticMarkup), [anchor](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/a).
- Lines 19–42. Build only the offline resource and turn off other registration paths. [vite](https://vite-pwa-org.netlify.app/guide/inject-manifest), [register](https://vite-pwa-org.netlify.app/guide/register-service-worker), [build](https://developer.chrome.com/docs/workbox/modules/workbox-build).
- Lines 43–82. Reject any extra or unversioned precache entry, preserve HTTP errors and constrain navigation. [precache](https://developer.chrome.com/docs/workbox/modules/workbox-precaching), [routing](https://developer.chrome.com/docs/workbox/modules/workbox-routing), [network](https://developer.mozilla.org/en-US/docs/Web/API/Window/fetch), [fallback](https://web.dev/articles/offline-fallback-page).
- Lines 83–99. Keep an explicit registration and preserve the waiting phase. [worker](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerContainer/register), [waiting](https://web.dev/articles/service-worker-lifecycle), [register](https://vite-pwa-org.netlify.app/guide/register-service-worker).
- Lines 100–107. Keep optional delivery and background replay independent of navigation. [sync](https://developer.chrome.com/docs/workbox/modules/workbox-background-sync), [push](https://developer.mozilla.org/en-US/docs/Web/API/PushManager/subscribe), [notify](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerGlobalScope/notificationclick_event).
- Lines 108–114. Wait for activation and verify cache contents and edge headers separately. [headers](https://developers.cloudflare.com/workers/static-assets/headers/), [cache](https://developer.mozilla.org/en-US/docs/Web/API/Cache), [navigate](https://playwright.dev/docs/service-workers), [testing](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorker/state).

### 15-site-generation/validate-pwa-kit.mjs

- Lines 1–53. Check the local install profile, shortcuts and screenshot inventory. [spec](https://www.w3.org/TR/appmanifest/), [screens](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/screenshots), [purpose](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/shortcuts).
- Lines 54–77. Distinguish static syntax and resource checks from actual registration. [worker](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerContainer/register), [fallback](https://web.dev/articles/offline-fallback-page).
- Lines 78–124. Require a root navigation independent of the fallback location and reject forced refresh and external dependencies. [refresh](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/http-equiv), [anchor](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/a), [url](https://developer.mozilla.org/en-US/docs/Web/API/URL), [fallback](https://web.dev/articles/offline-fallback-page).
- Lines 125–168. Resolve head links against the active document base and check the site profile. [meta](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/link), [theme](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/theme-color), [icon](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/icons), [url](https://developer.mozilla.org/en-US/docs/Web/API/URL).

### tests/site-pwa.test.mjs

- Lines 1–119. Construct binary fixtures, scoped resources and a static fallback. [png](https://www.w3.org/TR/png-3/), [icon](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/icons), [manifest](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest), [node](https://nodejs.org/api/test.html).
- Lines 120–220. Exercise rejected assets, malformed manifests and active head requirements. [screens](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/screenshots), [spec](https://www.w3.org/TR/appmanifest/), [meta](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/link).
- Lines 221–295. Check substituted build output, missing dependencies and nested pages. [fallback](https://web.dev/articles/offline-fallback-page), [install](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable), [url](https://developer.mozilla.org/en-US/docs/Web/API/URL).
- Lines 296–308. Reproduce false positives for relative links, downloads and automatic reloads. [anchor](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/a), [refresh](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/http-equiv).

### tests/offline-routing.test.mjs

- Lines 1–41. Exercise the extracted worker with invalid injection, scope and HTTP failure controls. [ts](https://nodejs.org/api/typescript.html), [precache](https://developer.chrome.com/docs/workbox/modules/workbox-precaching), [routing](https://developer.chrome.com/docs/workbox/modules/workbox-routing), [network](https://developer.mozilla.org/en-US/docs/Web/API/Window/fetch).

### tests/offline-routing.runtime.mjs

- Lines 1–50. Type-check and build the actual snippets, then serve a loopback fixture. [vitecfg](https://vite.dev/config/), [vite](https://vite-pwa-org.netlify.app/guide/inject-manifest), [http](https://nodejs.org/api/http.html), [context](https://playwright.dev/docs/api/class-browsercontext).
- Lines 51–90. Check working control, fallback, network failure, HTTP errors, eviction and two-tab waiting behavior. [navigate](https://playwright.dev/docs/service-workers), [waiting](https://web.dev/articles/service-worker-lifecycle), [testing](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorker/state), [cache](https://developer.mozilla.org/en-US/docs/Web/API/Cache).

## External boundary

Playwright 1.66.0, Vite 8.4.3, vite-plugin-pwa 2.0.0 and Workbox 7.4.1 ran locally. The plugin emits a deprecated inlineDynamicImports option warning. Hosted cache behavior, device installation and optional push delivery remain outside the fixture.

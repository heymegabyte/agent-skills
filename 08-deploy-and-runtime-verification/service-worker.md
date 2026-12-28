---
name: "Service Worker and Offline"
version: "2.0.0"
updated: "2026-12-14"
description: "React and Vite PWA release checks with a Workbox public fallback, deliberate updates, optional push and Cloudflare coordination."
---

# Service worker and offline behavior

Use a single [Vite PWA injectManifest build](https://vite-pwa-org.netlify.app/guide/inject-manifest). Keep the existing React 19, TanStack Router and `@theme.tools/ui` setup. Inspect the active registration before changing plugins. Two workers on the same scope can replace one another.

## Public offline document

- Generate a self-contained `offline.html` from the shared React layout at build time. Render a short heading, connection advice, verified public contact details where relevant and an ordinary root-relative link to `/`. Never report an unconfirmed submission as successful.
- Use [renderToStaticMarkup](https://react.dev/reference/react-dom/server/renderToStaticMarkup) for a noninteractive fallback. Include language, viewport, title and noindex. The page must work without hydration, remote fonts, images or event handlers. Respect the deployed style policy.
- Place the result in the Vite public directory before building. Verify the final document in `dist/` is ≤30 KiB. Reject a missing fallback or a response that silently returns the SPA instead.
- Supply the real `site.webmanifest` and icons through the same public directory. Include the manifest link in every route head. The example assumes the site runs at the origin root.

## Vite configuration

Merge these settings into the application configuration. Keep the existing React plugin, routes and CSS settings. Install compatible versions of `vite-plugin-pwa`, `workbox-precaching` and `workbox-routing` in the consumer. The plugin emits the worker. The client registers it explicitly.

```typescript
// vite.config.ts
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      injectRegister: false,
      manifest: false,
      includeManifestIcons: false,
      injectManifest: { globPatterns: ['offline.html'] },
    }),
  ],
});
```

## Service worker entry

Compile this entry separately with TypeScript's WebWorker library. The single injection point receives the final file revision. [Precache lookup](https://developer.chrome.com/docs/workbox/modules/workbox-precaching) resolves that revision. The [first matching Workbox route](https://developer.chrome.com/docs/workbox/modules/workbox-routing) owns the request.

```typescript
// src/sw.ts
import { cleanupOutdatedCaches, matchPrecache, precache } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: Array<string | { url: string; revision?: string | null }> };

const files = self.__WB_MANIFEST;
const entry = files[0];
if (files.length !== 1 || !entry || typeof entry === 'string' ||
    entry.url !== 'offline.html' || typeof entry.revision !== 'string' || !entry.revision.trim()) {
  throw new Error('Expected only the revisioned offline document');
}
precache(files);
cleanupOutdatedCaches();

const publicPages = new Set(['/', '/about', '/contact']);
registerRoute(
  ({ request, url, sameOrigin }) =>
    sameOrigin && request.mode === 'navigate' && publicPages.has(url.pathname) && !url.search,
  async ({ request }) => {
    try {
      return await fetch(request);
    } catch {
      return (await matchPrecache('/offline.html')) ??
        new Response('Offline. Try again later.', { status: 503 });
    }
  },
  'GET',
);
```

- Replace the example paths with the approved public route inventory. Require a public, invariant fallback with no cookies, user data or per-request content. Ensure static routing serves that exact document before any SPA catch-all.
- Exclude redirects and header-only routing differences at the origin. A network failure can use the fallback. Preserve server responses including 401, 404 and 500. Leave API calls, private pages, mutations and unknown destinations to the network. Avoid a second fetch listener calling `respondWith`.
- For additional offline functionality, allowlist public immutable assets and test storage limits, invalidation and eviction. Test the plain-text fallback after eviction. A first visit without connectivity cannot install the worker.

## Registration and updates

Call once from the browser entry, outside React rendering. [Manual registration](https://vite-pwa-org.netlify.app/guide/register-service-worker) requires HTTPS or localhost. Use paths and scope relative to the deployed base when serving a subdirectory.

```typescript
// src/register.ts
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch((error: unknown) => {
    console.error('Service worker registration failed', error);
  });
}
```

- Allow the [default waiting phase](https://web.dev/articles/service-worker-lifecycle). An update activates after old clients close. An initial navigation may be uncontrolled even after registration. Check control on the next load.
- If the product requires an update prompt, handle an already waiting worker and newly installed updates. Coordinate all open tabs, preserve drafts, activate only after agreement and reload once on controller change. Keep previous hashed assets available during rollout.
- Inspect old cache names during migration. Remove obsolete application-owned entries, including any former API or HTML caches, without deleting unrelated origin storage. Workbox precache cleanup does not clear custom runtime caches.

## Optional background sync and push

- Require explicit product support before queuing a write. Preserve user intent, user identity boundaries, idempotency, retention limits, retry limits and a visible pending or failure state. Never automatically queue payments, authentication or sensitive forms.
- [Background Sync](https://developer.chrome.com/docs/workbox/modules/workbox-background-sync) normally retries thrown network failures. Handle HTTP errors separately. Test offline recovery, duplicate replay, sign-out, unsupported browsers and permanent rejection with synthetic data.
- Follow `06-build-and-slice-loop/notification-center.md` and the project's psnotify binding. Request [push subscription](https://developer.mozilla.org/en-US/docs/Web/API/PushManager/subscribe) from a user action, with `userVisibleOnly: true` and the VAPID public key. Keep signing server-side.
- Validate optional push data against the product schema. Use a generic fallback for absent or malformed data. Show a non-sensitive notification with `event.waitUntil`. Resolve an approved route identifier to a fixed same-origin destination on [notification click](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerGlobalScope/notificationclick_event). Focus an existing matching window or open it.
- Test denied permission, preference changes, unsubscribe, expired subscriptions and account changes before enabling delivery.

## Cloudflare and browser verification

- Serve `/sw.js` as JavaScript with revalidation and a stable URL. Check the manifest, offline HTML and scope on the live host. [Cloudflare static headers](https://developers.cloudflare.com/workers/static-assets/headers/) and Worker-generated response headers have separate owners.
- [Cache Storage ignores HTTP cache directives](https://developer.mozilla.org/en-US/docs/Web/API/Cache). Edge cache rules, CDN purges and browser HTTP cache expiry do not clear service worker storage. Inspect keys and response bodies across a release and a rollback.
- In a fresh [Chromium test](https://playwright.dev/docs/service-workers), visit online, wait with a deadline for the registration’s active worker to reach `activated`, await `navigator.serviceWorker.ready`, reload and assert controller presence. Inspect the precache for only the approved fallback. Check HTTP errors online before toggling connectivity.
- Go offline in the same browser context. Verify an approved navigation shows the fallback. A private API request must fail without a cached response. Restore connectivity, follow the retry link and verify real content.
- Repeat with a second tab, an updated build and an old tab containing an unsaved draft. Test actual supported devices separately. Verify connected journeys also work with service workers unavailable.

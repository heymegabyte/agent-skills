---
name: "Web Manifest System"
version: "2.1.0"
updated: "2026-12-14"
description: "Publish one stable application identity, validate actual icons and screenshot dimensions, and compare the served manifest with the approved build."
---

# Web manifest system

## Own one application identity

For a root application, emit `/site.webmanifest` once from the production build. Link it from the shared head of every public route. Keep the self-contained `/offline.html` fallback independent of linked assets. Use the same public paths in Vite, the Worker and the static checks.

Choose a stable `id` before first install. For an existing app, preserve its resolved identity, including any historical query. Check installed clients before changing the manifest URL. Keep campaign parameters out of a new identity.

## Root manifest

This fixture assumes a library with working catalog and hours routes. Replace the names, language, theme and resources with approved values. Check the launch URL and each shortcut on the published origin.

```json
{
  "name": "Willow Library",
  "short_name": "Willow",
  "description": "Browse the collection and find branch opening hours.",
  "lang": "en",
  "dir": "ltr",
  "id": "/",
  "start_url": "/",
  "scope": "/",
  "display": "standalone",
  "theme_color": "#060610",
  "background_color": "#060610",
  "categories": ["books", "education"],
  "prefer_related_applications": false,
  "icons": [
    { "src": "/favicon-16x16.png", "sizes": "16x16", "type": "image/png" },
    { "src": "/favicon-32x32.png", "sizes": "32x32", "type": "image/png" },
    { "src": "/apple-touch-icon.png", "sizes": "180x180", "type": "image/png" },
    { "src": "/android-chrome-192x192.png", "sizes": "192x192", "type": "image/png", "purpose": "any" },
    { "src": "/android-chrome-512x512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" },
    { "src": "/android-chrome-maskable-512x512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ],
  "screenshots": [
    { "src": "/screenshots/catalog-wide.png", "sizes": "1280x720", "type": "image/png", "form_factor": "wide", "label": "Catalog on desktop" },
    { "src": "/screenshots/catalog.png", "sizes": "390x844", "type": "image/png", "form_factor": "narrow", "label": "Catalog on mobile" },
    { "src": "/screenshots/hours.png", "sizes": "390x844", "type": "image/png", "form_factor": "narrow", "label": "Branch hours on mobile" }
  ],
  "shortcuts": [
    { "name": "Catalog", "url": "/catalog", "icons": [{ "src": "/icons/catalog.png", "sizes": "96x96", "type": "image/png" }] },
    { "name": "Hours", "url": "/hours", "icons": [{ "src": "/icons/hours.png", "sizes": "96x96", "type": "image/png" }] }
  ]
}
```

- The local profile requires general 192px and 512px PNGs plus a maskable PNG. Give maskable artwork an opaque background. Keep the mark within the centered safe circle whose diameter is 80% of the shorter side.
- Use shortcuts for real in-scope destinations. The 96px shortcut icons are a design choice. Add share targets only when the app can handle the declared input, cancellation and unsupported data.
- Add a display override or platform extension only after testing the corresponding layout and fallback. Test window controls for overlap. Keep related application entries limited to genuine counterparts.

## Capture real views

Capture the rendered candidate with Playwright after the expected content and fonts are ready. Use synthetic public data, device scale factor one and viewport screenshots. Match the three PNG paths above. Verify the decoded dimensions before publishing.

The local gate requires at least three distinct paths covering both explicit form factors. For Chrome’s richer install presentation, keep each side between 320 and 3840 pixels, the longest side at most 2.3 times the shortest and the aspect ratio consistent within each form factor. Recapture at the intended size instead of stretching the image.

## Shared head fragment

Render these elements once with the application’s route metadata. Localize the app name and keep the document language and direction accurate.

```html
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#060610">
<meta name="color-scheme" content="dark">
<meta name="application-name" content="Willow Library">
<meta name="apple-mobile-web-app-title" content="Willow">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<link rel="manifest" href="/site.webmanifest">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
```

## Route and discovery files

- Add the actual title, description, robots policy, canonical URL and matching social previews per route. Supply an accessible 1200 × 630 preview with a public absolute URL. Keep the profile’s `/og-image.png` and `/og.png` paths aligned.
- Reserve alternate links for equivalent representations. Link sibling products through navigation. Use `sameAs` only for the same entity. Include structured data supported by visible content and validate each chosen type.
- Publish `/robots.txt` with an absolute sitemap reference. Include canonical public URLs in `/sitemap.xml` with accurate significant modification dates. Keep `/.well-known/security.txt` current with a monitored contact and expiration.
- Ship the local asset checklist, including the favicon set, pinned tab, `/humans.txt` and `/browserconfig.xml`. Add OpenSearch only for a working search service. Test gallery controls separately from installation.
- Use measured font preloads and connection hints for needed origins. Keep policy headers in the serving layer. Avoid duplicate head entries from competing generators.

## Verify each release

Run `node 15-site-generation/validate-pwa-kit.mjs dist` from the installed catalog with the real build path in place of `dist`. Run the asset and route metadata validators as well. Use this Node 24 check with the canonical origin and the parsed manifest from the approved build.

```js
import { deepStrictEqual } from 'node:assert';

export async function verifyManifest(origin, expected, send = fetch) {
  const url = new URL('/site.webmanifest', origin);
  const response = await send(url, {
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
  });
  const mime = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (response.status !== 200 || mime !== 'application/manifest+json') {
    throw Error('Unexpected manifest response');
  }
  deepStrictEqual(await response.json(), expected);
}
```

Verify every linked resource on the serving release. Check actual icon masks and screenshots in browser developer tools. Exercise installation, launch, shortcuts and upgrades on supported devices. An exact response match cannot establish installation or cache behavior.

Use the [service worker guide](../08-deploy-and-runtime-verification/service-worker.md) for the single root `/sw.js`, offline navigation, update handling and emergency rollback. Preserve unrelated caches and unsaved work. Test both fresh and previously controlled clients.

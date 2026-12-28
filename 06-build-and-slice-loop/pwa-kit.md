---
name: "pwa-kit"
description: "Ship a validated install manifest, three real screenshots and a public offline fallback with deliberate updates."
updated: "2026-12-14"
---

# PWA release kit

## Establish the installation profile

Use the [web manifest guide](web-manifest-system.md) for the complete example. The project profile uses a stable root identity, root scope and a public launch route. Keep campaign parameters out of the identity. Match the worker’s public route policy to the launch URL.

- Link `/site.webmanifest` exactly once in each public head. Serve the actual manifest as JSON. Keep the document language, writing direction and installed names consistent.
- Use actual theme and background colors. Include the two mobile capability tags, theme color and 180 × 180 Apple touch icon required by the project validators.
- Supply real 192 × 192 and 512 × 512 app icons and a separately reviewed maskable design. Test cropping on supported platforms. Include only shortcuts and categories the application supports.

## Capture real previews

The local validator requires three distinct screenshot paths including both wide and narrow entries. Capture the approved public production build on a local preview server. Run this Node helper with a Playwright browser and a readiness callback that receives the page and path, verifies route-specific content and waits for visible media.

```js
export async function capture(browser, origin, ready) {
  const previews = [];
  for (const [width, height, form, label, path, file] of [
    [1280, 720, 'wide', 'Catalog on desktop', '/catalog', 'catalog-wide'],
    [390, 844, 'narrow', 'Catalog on mobile', '/catalog', 'catalog'],
    [390, 844, 'narrow', 'Branch hours on mobile', '/hours', 'hours'],
  ]) {
    const url = new URL(path, origin).href;
    const context = await browser.newContext({
      viewport: { width, height }, deviceScaleFactor: 1, serviceWorkers: 'block',
    });
    try {
      const page = await context.newPage();
      const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 });
      if (response?.status() !== 200 || response.request().redirectedFrom() ||
          page.url() !== new URL(url).href) throw Error('Unexpected preview document');
      await ready(page, path);
      await page.evaluate(async () => { await document.fonts.ready; });
      if (page.url() !== new URL(url).href) throw Error('Preview route changed');
      const bytes = await page.screenshot({ type: 'png', fullPage: false, animations: 'disabled' });
      if (bytes.length < 24 || bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' ||
          bytes.toString('ascii', 12, 16) !== 'IHDR' ||
          bytes.readUInt32BE(16) !== width || bytes.readUInt32BE(20) !== height) {
        throw Error('Unexpected preview dimensions');
      }
      const sizes = width + 'x' + height;
      previews.push({ bytes, entry: {
        src: '/screenshots/' + file + '.png', sizes, type: 'image/png',
        form_factor: form, label,
      } });
    } finally {
      await context.close();
    }
  }
  return previews;
}
```

Write each buffer at its declared path inside the staged public output. Set the manifest’s screenshots to the returned entries and localize labels. Decode and inspect every final file. These are viewport captures. Verify real device presentation separately. Exclude personal data, test banners and unfinished states.

## Build the offline route

Follow the [service worker build](../08-deploy-and-runtime-verification/service-worker.md) for the single registration and precache entry. Generate the self-contained public fallback with the shared React layout. Include connection guidance and a normal link to `/`. Keep the file within 30 KiB. Add verified public contact details where useful.

Serve `/sw.js` as revalidating JavaScript. Keep API traffic and personalized responses out of the public cache. Present an offline explanation only on an approved navigation after network failure. Preserve the original server response on HTTP errors.

## Coordinate updates

Allow a new worker to wait while existing tabs finish work. Preserve unsaved drafts and previous assets. If adding an update prompt, include an explicit defer action, coordinate all clients and reload at most once after agreement and a controller change.

## Release checks

Run the packaged checks from the repository root with the project directory containing `dist/`.

```bash
node 15-site-generation/validate-pwa-kit.mjs "$PROJECT_DIR"
node 15-site-generation/validate-favicon-set.mjs "$PROJECT_DIR"
```

- Confirm the installed identity, launch URL, icon crop and preview labels on supported devices. Record browser and OS versions. The [Lighthouse PWA category was removed](https://github.com/GoogleChrome/lighthouse/releases/tag/v12.0.0).
- Use a fresh browser context to test initial online navigation, control on reload, offline fallback and recovery. Verify the application remains usable when registration is unavailable.
- Rehearse an update with two open tabs and a pending draft. Test cache eviction, server errors, unknown routes and the release rollback path. Record the serving version and observed outcomes.

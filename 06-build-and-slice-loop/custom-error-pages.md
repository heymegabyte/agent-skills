---
name: "Custom Error Pages"
version: "2.1.0"
updated: "2026-12-14"
description: "Return branded 404, 500 and 503 documents, preserve API error contracts and distinguish offline navigation from HTTP failures."
---

# Custom error pages

## Own the original response

Resolve missing routes in the Worker before streaming HTML. Check [Cloudflare asset routing](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/) so a catch-all SPA document cannot mask the status. Test the original path on a cold direct request.

- **404**. Use “Page not found” and a working “Go home” link. Include navigation, verified popular destinations and [search](site-search.md) when available. Keep the original URL.
- **500**. Explain that the service encountered a problem. Offer contact and a safe return path. For a failed write, help the user check its outcome before retrying. Avoid claims about notification delivery.
- **503**. Explain the temporary interruption. Show a recovery estimate only when confirmed. Link to independent status information if available. Use an integer Retry-After delay in seconds when known.

## Prepare independent brand documents

Build complete localized documents from the application’s React layout and `@theme.tools/ui` with [renderToStaticMarkup](https://react.dev/reference/react-dom/server/renderToStaticMarkup). Bundle the results with the Worker so error delivery needs no database, client JavaScript or remote service.

Supply language, viewport, brand typography and colors, a descriptive title, one main heading and visible keyboard focus. Keep recovery links usable with styles disabled. For this example the English title is “Page not found — Atlas”.

A client error boundary can restore usable navigation after a rendering failure. It cannot change an HTTP status already sent. Handle server failures before committing the response.

## Register the Hono handlers

Call `install` on the top-level app before ordinary routes. Pass pre-rendered HTML strings keyed by status. The example reserves `/api` for problem JSON. Extend the classifier for other machine routes and keep asset misses out of document routing.

```js
export function install(app, { pages, maintenance, report }) {
  const titles = { 404: 'Not Found', 500: 'Internal Server Error', 503: 'Service Unavailable' };
  for (const code of Object.keys(titles)) {
    if (typeof pages[code] !== 'string' || !pages[code].trim()) throw Error('Missing page ' + code);
  }

  function respond(c, status, seconds) {
    const { path, method } = c.req;
    const api = path === '/api' || path.startsWith('/api/');
    const headers = new Headers({
      'Content-Type': api ? 'application/problem+json' : 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    if (status === 503 && Number.isSafeInteger(seconds) && seconds >= 0) {
      headers.set('Retry-After', String(seconds));
    }
    const body = api
      ? JSON.stringify({ type: 'about:blank', title: titles[status], status })
      : pages[status];
    return new Response(method === 'HEAD' ? null : body, { status, headers });
  }

  app.notFound(c => respond(c, 404));
  app.onError(async (error, c) => {
    if (typeof error.getResponse === 'function') return error.getResponse();
    try {
      await report(error);
    } catch {
      // Monitoring failures must leave the recovery response available.
    }
    return respond(c, 500);
  });
  app.use('*', async (c, next) => {
    if (c.req.path === '/api/health') return next();
    const window = await maintenance(c);
    if (window === null) return next();
    return respond(c, 503, window.seconds);
  });
}
```

- Return `null` for normal operation or a validated maintenance object with optional `seconds`. If using KV, plan for propagation delay and test a failed lookup. Keep readiness truthful during maintenance.
- Supply a bounded, scrubbed server-side reporting adapter. Avoid duplicate capture when an integration already records handled failures. Only delegate `getResponse()` to trusted framework exceptions with approved public responses.
- Routes that return explicit error responses bypass these handlers. Reuse the same documented API shape in route-level failures. Match HTTP status and problem status. Verify HEAD headers without requiring a body.

## Keep offline navigation separate

Use the [service worker guide](../08-deploy-and-runtime-verification/service-worker.md) to precache a self-contained public offline document. Offer connection advice and a safe home link. Show it for eligible public navigation when fetching fails and no matching public document is available.

Preserve received 404, 500 and 503 responses. A resolved HTTP failure is distinct from network rejection. Exclude API calls, assets and form writes from the document fallback. Never claim a submission succeeded offline.

## Verify status and recovery

Call this Playwright helper with an unused route and the expected brand. Run it before service-worker installation and under an active worker. Test with JavaScript disabled as well.

```js
export async function checkMissing(page, path, brand) {
  const response = await page.goto(path);
  if (response?.status() !== 404 || response.request().redirectedFrom()) {
    throw Error('Expected direct 404');
  }
  if (await page.title() !== 'Page not found — ' + brand) throw Error('Unexpected title');
  await page.getByRole('heading', { level: 1, name: 'Page not found', exact: true })
    .waitFor({ state: 'visible', timeout: 5000 });
  const home = page.getByRole('link', { name: 'Go home', exact: true });
  await home.waitFor({ state: 'visible', timeout: 5000 });
  if (await home.getAttribute('href') !== '/') throw Error('Unexpected destination');
}
```

Follow the home link and verify the destination. In isolated fixtures force a handler exception and a maintenance window. Check the wire status, rendered recovery text, API content type and retry hint. Disable the network separately and verify offline recovery on reconnection.

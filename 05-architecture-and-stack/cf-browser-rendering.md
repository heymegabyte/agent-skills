---
name: "cf-browser-rendering"
priority: 2
pack: "architecture"
triggers:
  - "screenshot"
  - "OG card"
  - "og image"
  - "pdf generation"
  - "headless browser"
  - "web scraping"
  - "puppeteer"
  - "playwright"
  - "browser rendering"
  - "visual qa"
  - "automated screenshot"
paths:
  - "**/wrangler.{toml,jsonc}"
  - "**/og/**"
  - "**/screenshots/**"
  - "**/pdf/**"
---

# Cloudflare Browser Run

Use Quick Actions to capture one public page or a fixed HTML card. Use a browser session for interactions, selector checks or several outputs from the same page.

## Choose the budget first

- [Pricing](https://developers.cloudflare.com/browser-run/pricing/) distinguishes browser time from browser concurrency. Sessions can incur both charges. Quick Actions use browser time.
- Check the account’s [limits](https://developers.cloudflare.com/browser-run/limits/) before scheduling parallel work. Budget idle time until a session closes.
- Keep the last verified output on failure. Queue a bounded retry for throttling using the provider delay when available. Never publish the error body.

## Quick Actions from a build job

Save as `render.mjs`. Pass the account and authorized service configuration from the build environment. The three named outputs use fixed inputs.

- `snapshot` captures a 1200 × 630 viewport. Set the page readiness condition for your actual fixture before comparing visual baselines.
- `card` generates a public OG image from self-contained HTML. Use a text node for variable titles and test font loading and long lines.
- `document` prints the public fixture. For private reports, use a separate authorized workflow and private storage.

```js
export async function render(mode, account, token, send = fetch) {
  if (!['snapshot', 'card', 'document'].includes(mode)) throw Error('Unknown output');
  const pdf = mode === 'document';
  const action = pdf ? 'pdf' : 'screenshot';
  const body = mode === 'card'
    ? { html: '<!doctype html><body style="margin:0;background:#060610;color:#00e5ff"><h1>Launch notes</h1></body>' }
    : { url: 'https://example.com/' };
  if (!pdf) {
    body.viewport = { width: 1200, height: 630 };
    body.screenshotOptions = { type: 'png', fullPage: false };
  }
  const url = 'https://api.cloudflare.com/client/v4/accounts/' +
    encodeURIComponent(account) + '/browser-run/' + action;
  const res = await send(url, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(45000),
  });
  const mime = res.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (res.status !== 200 || mime !== (pdf ? 'application/pdf' : 'image/png')) {
    await res.body?.cancel();
    throw Error('Render failed with HTTP ' + res.status);
  }
  const bytes = new Uint8Array(await res.arrayBuffer());
  const prefix = pdf ? [37, 80, 68, 70, 45] : [137, 80, 78, 71, 13, 10, 26, 10];
  if (bytes.length <= prefix.length || !prefix.every((byte, i) => bytes[i] === byte)) {
    throw Error('Render format mismatch');
  }
  return bytes;
}
```

The prefix catches common response mixups. Decode the PNG and check dimensions or open the PDF and verify expected text before promotion. Limit buffered inputs to small, controlled fixtures.

## Browser binding for multi-step captures

Install `@cloudflare/puppeteer` in the consuming Worker. Add this binding to its existing Wrangler configuration and regenerate types. Check [compatibility settings](https://developers.cloudflare.com/browser-run/reference/configuration/) for the project date.

```toml
[browser]
binding = "MYBROWSER"
```

Save as `capture.mjs`. In a trusted job handler, import `puppeteer` from `@cloudflare/puppeteer` and call `await capture(binding => puppeteer.launch(binding), env.MYBROWSER)`.

```js
export async function capture(launch, binding) {
  const browser = await launch(binding);
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1200, height: 630 });
    const response = await page.goto('https://example.com/', {
      waitUntil: 'domcontentloaded', timeout: 20000,
    });
    if (!response?.ok()) throw Error('Unexpected http response');
    await page.waitForSelector('h1', { visible: true, timeout: 5000 });
    const heading = await page.evaluate(() => document.querySelector('h1')?.textContent?.trim());
    if (!heading) throw Error('Missing heading');
    const image = await page.screenshot({ type: 'png', fullPage: false });
    const report = await page.pdf({ format: 'A4', printBackground: true });
    return { heading, image, document: report };
  } finally {
    await browser.close();
  }
}
```

## Session lifetime and delivery

- A visible heading is a fixture-specific readiness check. For dynamic content wait for the application’s completed state. Return plain data from page evaluation.
- Close a dedicated browser on every exit. For [intentional reuse](https://developers.cloudflare.com/browser-run/features/reuse-sessions/), close the job’s pages and disconnect Puppeteer. Give one owner responsibility for final closure.
- Keep reuse within one trust boundary. Expect idle expiry and Worker eviction. A cached JavaScript handle alone cannot guarantee a live session.
- For a public OG route, serve a verified, versioned image from storage. On failure without a prior image, send an error with `Cache-Control: no-store`.
- Compare the screenshot and print output separately. Record the viewport, build revision, font set and readiness signal with each baseline.

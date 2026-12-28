---
name: "Evidence Collection"
version: "2.1.0"
updated: "2026-12-14"
description: "Capture approved synthetic browser evidence, finalize video, store private R2 artifacts and list committed manifests."
---

# Evidence collection

## Choose the minimum record

Use a synthetic fixture for recordings. Record the release, operation ID, start and end times, reviewed action names and observed outcome in the run ledger. Avoid raw field values, personal data and request bodies. Use an outcome-only record when capture is inappropriate.

## Finalize the browser recording

Run this portion in a Playwright job. Supply a unique temporary directory and a journey that verifies the intended outcome. Use one page. Record failures separately if the journey or capture throws.

```js
export async function record(browser, dir, journey) {
  const context = await browser.newContext({ recordVideo: { dir } });
  let video, image;
  try {
    const page = await context.newPage();
    video = page.video();
    await journey(page);
    image = await page.screenshot({ type: 'png' });
  } finally {
    await context.close();
  }
  return { image, path: await video.path() };
}
```

The local path belongs to the runner. For a remote browser use `video.saveAs` after closure. Inspect the whole video as well as screenshots before transferring approved bytes. Delete temporary files on every exit.

## Commit a small package in a Worker

Derive tenant and application IDs from authorized server state. Accept reviewed PNG and optional WebM bytes through the internal job interface. Check formats and enforce request limits before buffering. Stream larger recordings separately.

```js
function scope(tenant, app) {
  if (![tenant, app].every(x => typeof x === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(x))) {
    throw Error('Invalid scope');
  }
  return 'evidence/' + tenant + '/' + app + '/';
}

export async function commit(bucket, tenant, app, { image, video, outcome }) {
  const id = crypto.randomUUID();
  const prefix = scope(tenant, app) + id + '/';
  if (!['success', 'failed', 'partial'].includes(outcome)) throw Error('Missing outcome');
  const parts = [['end.png', image, 'image/png']];
  if (video !== undefined) parts.push(['run.webm', video, 'video/webm']);
  if (parts.some(([, data]) => !(data instanceof Uint8Array) ||
      !data.byteLength || data.byteLength > 8388608)) throw Error('Invalid artifact');
  const files = [];
  for (const [name, bytes, contentType] of parts) {
    const stored = await bucket.put(prefix + name, bytes, { httpMetadata: { contentType } });
    if (stored?.size !== bytes.byteLength) throw Error('Incomplete upload');
    files.push({ name, size: stored.size, contentType });
  }
  const manifest = { version: 1, id, outcome, files };
  const written = await bucket.put(prefix + 'manifest.json', JSON.stringify(manifest), {
    httpMetadata: { contentType: 'application/json' },
  });
  if (!written) throw Error('Missing manifest');
  return manifest;
}

export async function* committed(bucket, tenant, app) {
  const prefix = scope(tenant, app);
  let cursor;
  do {
    const page = await bucket.list({ prefix, cursor });
    for (const { key } of page.objects) {
      if (!key.startsWith(prefix)) continue;
      const match = /^([0-9a-f-]{36})\/manifest\.json$/.exec(key.slice(prefix.length));
      if (match) yield match[1];
    }
    if (!page.truncated) return;
    if (!page.cursor || page.cursor === cursor) throw Error('Missing listing progress');
    cursor = page.cursor;
  } while (cursor);
}
```

A manifest marks completed storage, including a captured failed journey. Track acknowledged package IDs in the run ledger. Reconcile ambiguous writes and clean up abandoned prefixes. Paginated listings discover candidates. Validate the manifest and verify referenced objects before displaying a download.

## Private access and retention

```toml
[[r2_buckets]]
binding = "R2"
bucket_name = "evidence-bucket"
```

Keep the bucket private. Authorize each request against the application and package, then serve only listed files through the application. Return private, non-cacheable responses. Dashboard and chat links should open the authorized view.

Set a retention period from the approved data policy. Scope lifecycle rules to the intended prefix, test expiration and withdrawal, and reconcile ledger entries with removed artifacts.

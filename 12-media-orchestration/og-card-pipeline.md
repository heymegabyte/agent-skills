---
skill: og-card-pipeline
version: 2.0.0
tags: [cloudflare, workers, og, opengraph, satori, r2, media]
cross-links: [cf-browser-rendering, always, r2-patterns]
---

# Publish versioned social cards

Separate rendering from public delivery. Generate an approved 1200×630 JPEG of ≤100KB per public route using the [generation guide](og-image-generation.md). Serve it from a read-only handler with a stable URL for those exact bytes.

## Resolve published content

- Read the approved route manifest or use a [bound D1 query](https://developers.cloudflare.com/d1/worker-api/prepared-statements/) scoped to the site, locale, route and published revision. Stop on missing or unpublished records.
- Validate the discriminated input with the shared Zod schema. For an article, check title, category, public byline and date in the editorial time zone. For a product, verify the tagline, supporting line, approved mark and accent.
- Preserve the previous route-specific layout when appropriate. For a new layout, test a Sora title on `#060610` with a `#00E5FF` accent and a short supporting line. Verify contrast on the actual background.
- Use the shared renderer in a build job. Pin dependencies and font hashes. Keep the renderer wrapper and its Wasm artifact from the same package version.
- For Worker rendering use [precompiled modules](https://developers.cloudflare.com/workers/runtime-apis/webassembly/). Check bundle, CPU and memory limits. Share only immutable build inputs. Initialize the renderer once per isolate with a shared promise and recover after initialization failure.
- Test cold starts and concurrent requests. An isolate may disappear at any time. Keep request-bound streams and mutable site data local to the request.

## Publish in dependency order

1. Bind the correct bucket as `OG_BUCKET` in the [Worker configuration](https://developers.cloudflare.com/r2/api/workers/workers-api-usage/). Verify tenant ownership and use a dedicated public preview namespace.
2. Compute `cardKey` from the reviewed encoded bytes. Use that exact key for storage and its absolute HTTPS path for metadata. Track site, locale, route, revision, digest, MIME type, dimensions, byte count and rights in the release manifest.
3. Store the JPEG with `httpMetadata.contentType` set to `image/jpeg`. Use a conditional create and verify an existing object's bytes before reuse. Leave old keys unchanged.
4. Verify the object at the public URL, then publish the new page head. Refresh the mutable HTML cache using the authorized release workflow. Preserve the prior manifest for rollback.

## Public Worker handler

The sample checks the final SHA-256 digest on each origin read. Reserve this namespace for approved public images. Size, format and visual review happen during generation. The digest alone cannot establish those properties.

```js
export async function cardKey(bytes) {
  if (!(bytes instanceof Uint8Array) || !bytes.length || bytes.length > 100000)
    throw new Error('Outside card byte budget');
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const hex = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  return 'cards/' + hex + '.jpg';
}

export async function serveCard(bucket, key) {
  const fail = status => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
  if (typeof key !== 'string' || !/^cards\/[a-f0-9]{64}\.jpg$/.test(key)) return fail(404);
  try {
    const object = await bucket.get(key);
    if (!object) return fail(404);
    if (!Number.isInteger(object.size) || object.size < 1 || object.size > 100000 ||
        object.httpMetadata?.contentType !== 'image/jpeg') return fail(503);
    const bytes = new Uint8Array(await object.arrayBuffer());
    if (bytes.length !== object.size || await cardKey(bytes) !== key) return fail(503);
    return new Response(bytes, { headers: {
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'public, max-age=31536000, immutable, no-transform',
      ETag: object.httpEtag,
    } });
  } catch {
    return fail(503);
  }
}
```

Register this on the site's [Hono](https://hono.dev/docs/api/routing) app with its typed bucket binding. Log failed status, request ID and object key through the existing telemetry middleware. Keep errors out of edge caches and exclude this path from HTML fallbacks and automatic image optimization.

```ts
app.get('/cards/:file', c => serveCard(c.env.OG_BUCKET, 'cards/' + c.req.param('file')))
```

## Browser alternative

- When the pinned renderer cannot reproduce an approved composition, check [Browser Run pricing](https://developers.cloudflare.com/browser-run/pricing/) and available quota before using a browser job.
- Render the same internal template at 1200×630 with device scale one. Wait for explicit readiness, fonts and decoded images. Confirm the expected content and crop before capturing.
- Close the browser in a finally block. Encode and review the result under the same budget. Follow the identical publication sequence.

## Verification and retention

- Test valid and missing keys, unreadable storage and mismatched bytes locally. On the running revision verify HEAD and GET, status, content type, decoded size, actual bytes and SHA-256 against the manifest.
- Verify changed artwork produces a new path and the previous version still loads. Measure CDN behavior separately. A successful R2 read cannot prove an edge hit.
- Inspect initial HTML for the exact published card and check the relevant sharing surfaces. Use [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/) for authorized public pages. A new URL cannot force a platform to refresh cached page metadata.
- Retain keys referenced by live pages, rollback releases, shared URLs and outstanding cache lifetimes. Account for links that can outlive a release. Use long immutable caching only where rights and retention allow it.
- Limit automatic expiry to disposable objects. For cleanup, page through the entire [R2 listing](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/) using the continuation cursor. Compare with retained manifests and produce a dry run of unreachable candidates.
- Recheck references and ownership immediately before authorized deletion. Preserve uncertain entries. Monitor storage and request costs, failed reads, artwork expiry and stale metadata.

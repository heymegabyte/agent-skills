---
name: "Image Optimization Pipeline"
description: "Process confirmed uploads, store verified dimensions and render responsive images from available variants."
updated: "2026-12-14"
---

# Image optimization pipeline

Use the approved shared media processor in the consumer project. Keep the original private until its rights and intended publication are confirmed. Follow the [release rules](build-breaking-rules.md).

## Upload confirmation and queue

- Give each approved upload an immutable source key such as `originals/<upload-id>`. Uppy’s `upload-success` event can update the UI. Signing a request cannot confirm storage.
- Configure an R2 `object-create` notification for the `originals/` prefix. Handle completed `PutObject`, `CompleteMultipartUpload` and applicable `CopyObject` actions. Keep derivatives outside that prefix.
- Verify the bucket, action, key, object size and ETag against the current object and pending record. Check approved file type, decoded dimensions, rights and processing limits before conversion.
- Use one trigger per workflow. With R2 notifications, bind the existing queue to its consumer and provision a monitored dead-letter queue. Configure the R2 rule separately.

```toml
[[queues.consumers]]
queue = "image-processing"
max_batch_size = 5
max_retries = 3
dead_letter_queue = "image-processing-failed"
```

## Choose the processing runtime

- Use native Sharp in a supported Node process, build step or container. Workers can use the Cloudflare Images binding with an R2 body stream. Check binding, format and resource limits first.
- Process a bounded number of images at a time. Track per-job input bytes, decoded pixels and output bytes. Route animation, multipage inputs, protected marks and special color profiles for separate review.
- In the Node example, pass Sharp with `metadata().autoOrient` support, an approved single-frame sRGB image and a storage callback. Adjust the example’s pixel ceiling for available memory.
- The callback writes under a fresh versioned prefix using the supplied filename and MIME type. It returns a public path only after readback verifies bytes, dimensions and content type.

## Generate the manifest

```js
export function widths(native) {
  if (!Number.isSafeInteger(native) || native < 1) throw new Error('Invalid width');
  return [...new Set([320, 640, 1280, 1920].map(w => Math.min(w, native)))];
}

export async function encode(sharp, input, store) {
  const image = sharp(input, { limitInputPixels: 16_000_000 });
  const meta = await image.metadata();
  if ((meta.pages ?? 1) !== 1 || !['jpeg', 'png', 'webp', 'avif', 'heif'].includes(meta.format))
    throw new Error('Review source format');
  const plan = widths(meta.autoOrient.width);
  const fallback = meta.hasAlpha ? 'png' : 'jpeg';
  const rows = [];
  for (const width of plan) {
    const formats = width === plan.at(-1) ? ['avif', 'webp', fallback] : ['avif', 'webp'];
    for (const format of formats) {
      const options = format === 'png' ? {} : { quality: format === 'avif' ? 70 : 80 };
      const { data, info } = await image.clone().autoOrient()
        .resize({ width, withoutEnlargement: true })
        .toFormat(format, options).toBuffer({ resolveWithObject: true });
      if (info.width !== width) throw new Error('Unexpected output width');
      const url = await store(width + '.' + format, data, 'image/' + format);
      rows.push({ url, format, width: info.width, height: info.height, bytes: data.length });
    }
  }
  picture(rows);
  return rows;
}

export function picture(rows) {
  const seen = new Set();
  for (const { format, width, height, url } of rows) {
    if (!['avif', 'webp', 'jpeg', 'png'].includes(format) ||
        ![width, height].every(n => Number.isSafeInteger(n) && n > 0) ||
        typeof url !== 'string' || !/^\/(?!\/)[^\s,]+$/.test(url) ||
        seen.has(format + width)) throw new Error('Invalid variant');
    seen.add(format + width);
  }
  const fallbacks = rows.filter(r => ['jpeg', 'png'].includes(r.format));
  if (fallbacks.length !== 1) throw new Error('Expected one fallback');
  const sources = [];
  for (const format of ['avif', 'webp']) {
    const srcSet = rows.filter(r => r.format === format).sort((a, b) => a.width - b.width)
      .map(r => r.url + ' ' + r.width + 'w').join(', ');
    if (srcSet) sources.push({ type: 'image/' + format, srcSet });
  }
  return { fallback: fallbacks[0], sources };
}
```

## Commit and recover

- Validate the resulting records against the source revision, planned formats, paths and [compression limits](compression-pipeline.md). Inspect transparency, orientation and the real fallback.
- Treat deliveries as at least once. Deduplicate by immutable upload ID and recipe revision. For long jobs, persist the job before acknowledging dispatch and monitor completion separately.
- Publish the complete manifest in one conditional D1 update bound to upload ID, source version, recipe revision and pending state. Require `meta.changes === 1`. On zero, distinguish an already completed job from stale or missing work.
- Acknowledge each completed or reconciled delivery individually. Retry transient errors within the configured limit. Record permanent failures for review. Reconcile missed jobs and clean up unreferenced derivatives after the rollback window.
- Keep the last verified manifest active during processing. A failed conversion or replaced source must never expose partial output.

## Render through the shared React component

- Pass `picture(rows)` to the project’s React 19 image adapter in `@theme.tools/ui`. Check the installed API. For each source pass `type`, `srcSet` and the actual layout’s `sizes`.
- Use the fallback URL and measured dimensions for the final `img`. Supply contextual alt text. Reserve space before image fetch. Use a reviewed dominant color or a tiny blurred preview only when helpful and within budget.
- Put the LCP candidate in initial HTML, eager with high fetch priority. Preload only for measured late discovery. Lazy-load offscreen content.

## On-demand Cloudflare transformations

- Verify the zone has transformations enabled and the source is authorized and reachable. Check current plan allowances and expected unique transformations.
- For an approved public source try `/cdn-cgi/image/width=640,fit=scale-down,quality=80,format=auto/media/hero.jpg`. Check the actual MIME type and width for each negotiated response.
- Use a bounded set of supported dimensions. For private R2 input use the authorized binding path. Keep a tested fallback and verify error behavior, cache freshness and origin availability.

## Quality and delivery

- Treat encoder quality settings as starting points. Compare measured output sizes and visual results on real devices and at the six review sizes.
- Enforce ≤150KB per hero, ≤200KB per image, ≤500KB per page of images and ≤100KB per route preview card. Apply stricter approved slot budgets.

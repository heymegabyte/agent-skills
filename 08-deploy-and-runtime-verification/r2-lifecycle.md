# R2 release inventory and retention

Review a single retired release under an immutable prefix. Build a proposal for human review. Never infer that an asset is unused from its filename, extension, age or absence from the homepage.

## Establish ownership

- Publish each build under `releases/<release-id>/`. Store the complete key, byte count and R2 ETag returned by the upload for every object in an independent release ledger.
- Upload and verify the new release before switching the serving pointer. Keep previous versions available to open tabs, offline clients, gradual deployments and rollback.
- Protect every still-referenced release, including lazy imports, CSS dependencies, media, service worker precaches and shared runtime assets. Check the complete upload inventory against the build output.
- Keep customer content, templates, backups and shared assets outside the disposable namespace. Treat unclassified legacy prefixes as protected.

## Collect the inventory

Use the application’s authorized read-only inventory capability. The Workers binding below returns structured records. If using R2’s S3-compatible listing or REST list endpoint, use its own pagination fields and preserve exact object keys. Check the installed CLI help before relying on an object command.

Obtain current, retained and retired release IDs from the authoritative ledger within one release lease. Include every other active version in the retained set. Validate the retirement deadline against the longest applicable client, rollback and retention window.

## Produce a bounded dry run

Pass timestamps in epoch milliseconds from a trusted clock. Supply `objects` from the original immutable manifest. Use this example for small releases. For larger releases checkpoint page progress and use a durable comparison table before issuing a proposal.

```js
export async function review(bucket, plan) {
  const { target, active, retained, retired, now, keepUntil, objects } = plan;
  const valid = id => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(id);
  if (!valid(target) || !valid(active) || !Array.isArray(retained) || !retained.every(valid) ||
      target === active || retained.includes(target) || retired !== true ||
      ![now, keepUntil].every(n => Number.isSafeInteger(n) && n > 0) || now < keepUntil ||
      !Array.isArray(objects) || !objects.length || objects.length > 5000) {
    throw Error('Unconfirmed retirement');
  }
  const prefix = 'releases/' + target + '/';
  const expected = new Map();
  for (const { key, size, etag } of objects) {
    if (typeof key !== 'string' || !key.startsWith(prefix) || key === prefix ||
        expected.has(key) || !Number.isSafeInteger(size) || size < 0 ||
        typeof etag !== 'string' || !etag.trim()) throw Error('Invalid release inventory');
    expected.set(key, { size, etag });
  }
  const proposal = [];
  const cursors = new Set();
  let cursor;
  for (let page = 0; page < 100; page++) {
    const batch = await bucket.list({ prefix, limit: 1000, cursor });
    if (!Array.isArray(batch.objects) || typeof batch.truncated !== 'boolean') {
      throw Error('Incomplete inventory response');
    }
    for (const { key, size, etag } of batch.objects) {
      const recorded = expected.get(key);
      if (!recorded || size !== recorded.size || etag !== recorded.etag) {
        throw Error('Inventory changed');
      }
      expected.delete(key);
      proposal.push({ key, size, etag });
    }
    if (!batch.truncated) {
      if (expected.size) throw Error('Missing release objects');
      return proposal;
    }
    cursor = batch.cursor;
    if (typeof cursor !== 'string' || !cursor || cursors.has(cursor)) throw Error('Invalid cursor');
    cursors.add(cursor);
  }
  throw Error('Inventory page budget exceeded');
}
```

ETags compare observed versions here. Use a separate content checksum for backup verification. R2 operations are strongly consistent, but a sequence of list calls does not freeze writers. Invalidate the proposal if the release lease changes or a writer can still modify that prefix.

## Review, approval and verification

Record the bucket, release ID, ledger revision, observation time, count, bytes and exact keys. Require explicit confirmation for production deletion. Keep review separate from the destructive operation.

Before an approved cleanup, hold the release lease and revalidate eligibility and every object against the approved proposal. Stop on any drift. Check retention holds and recoverability. Record partial failures individually.

Afterward re-list the exact prefix and check active and rollback journeys, including a lazy route. Verify edge behavior separately from bucket state. Retain the decision record.

## Lifecycle policy

- Use lifecycle expiration only for dedicated temporary prefixes with a firm maximum lifetime. Never apply a blanket age rule to served releases.
- Inspect existing rules, overlaps, bucket locks and incomplete multipart upload cleanup. Verify the resulting policy and actual expiration behavior in an isolated bucket.
- Compare storage, retrieval charges, minimum storage duration and operation costs before changing storage class. Recheck current pricing for the target jurisdiction.
- Monitor object growth and incomplete releases. Investigate unexplained changes before changing retention. See the [recovery guide](backup-and-disaster-recovery.md).

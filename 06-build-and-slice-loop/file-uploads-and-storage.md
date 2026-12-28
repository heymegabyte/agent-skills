---
name: "File Uploads and Storage"
version: "2.1.0"
updated: "2026-12-14"
description: "Reserve private R2 uploads, verify stored bytes against D1 receipts and handle progress, retries, resumable transfers and retirement."
---

# File uploads and storage

## Configure private storage

Add this binding to the consuming Worker alongside a D1 binding named `DB`. Use separate local fixtures. Keep the bucket private and give its upload prefix one writer.

```toml
[[r2_buckets]]
binding = "R2"
bucket_name = "uploads"
```

## Accept a bounded file

- Derive the tenant from authorized application state. Check membership and operation permissions on every request. Resolve the file by its server-issued ID. Keep the original name as display metadata only.
- Validate the request envelope with Zod. Bound actual bytes at ingress before buffering, including requests without a declared size. The example allows one nonempty file up to 8 MiB. Limit concurrency to the available Worker memory.
- Treat browser type, extension and short signatures as hints. Use a format-aware processor to verify the approved type, dimensions and resource limits. Pass validated output bytes to the storage helper.
- For a Hono route, create a reservation before transferring. Persist its ID with the operation and reuse it after a timeout. Return the receipt only after the verified write.

## Create the D1 ledger

Apply this schema through the owning migration. Use primary reads for transitions. A ready row identifies stored bytes. A separate approval determines publication.

```sql
CREATE TABLE uploads (
  tenant TEXT NOT NULL,
  id TEXT NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('pending','ready','retired')),
  size INTEGER,
  digest TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (tenant, id),
  CHECK (state != 'ready' OR
    (size IS NOT NULL AND size BETWEEN 1 AND 8388608 AND digest IS NOT NULL AND length(digest) = 64))
) STRICT;
CREATE INDEX uploads_page ON uploads(tenant, state, created_at, id);
```

## Confirm storage on every retry

Save as `uploads.mjs`. Use the same tenant and ID for all attempts. A conditional write preserves the first bytes stored at that key. R2 and D1 commit independently.

```js
function objectKey(tenant, id) {
  if (![tenant, id].every(x => typeof x === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(x))) {
    throw Error('Invalid upload scope');
  }
  return 'uploads/' + tenant + '/' + id;
}

export async function reserve(env, tenant) {
  const id = crypto.randomUUID();
  objectKey(tenant, id);
  await env.DB.prepare("INSERT INTO uploads(tenant,id,state) VALUES (?,?,'pending')")
    .bind(tenant, id).run();
  return id;
}

function read(env, tenant, id) {
  return env.DB.prepare('SELECT state,size,digest FROM uploads WHERE tenant=? AND id=?')
    .bind(tenant, id).first();
}

function hex(buffer) {
  return Array.from(new Uint8Array(buffer), x => x.toString(16).padStart(2, '0')).join('');
}

export async function save(env, tenant, id, bytes) {
  const key = objectKey(tenant, id);
  if (!(bytes instanceof Uint8Array) || !bytes.length || bytes.length > 8388608) {
    throw Error('Invalid byte count');
  }
  const row = await read(env, tenant, id);
  if (!row || row.state === 'retired') throw Error('Upload unavailable');
  const sha256 = await crypto.subtle.digest('SHA-256', bytes);
  const digest = hex(sha256);
  if (row.state === 'pending') {
    await env.R2.put(key, bytes, {
      onlyIf: new Headers({ 'If-None-Match': '*' }),
      sha256,
      httpMetadata: { contentType: 'application/octet-stream' },
    });
  }
  const stored = await env.R2.head(key);
  if (stored?.size !== bytes.length || !stored.checksums?.sha256 ||
      hex(stored.checksums.sha256) !== digest) throw Error('Unconfirmed bytes');
  await env.DB.prepare("UPDATE uploads SET state='ready',size=?,digest=? WHERE tenant=? AND id=? AND state='pending'")
    .bind(bytes.length, digest, tenant, id).run();
  const current = await read(env, tenant, id);
  if (current?.state !== 'ready' || current.digest !== digest || current.size !== bytes.length) {
    throw Error('Receipt unavailable');
  }
  return { id, size: current.size, digest };
}

export async function retire(env, tenant, id) {
  const key = objectKey(tenant, id);
  await env.DB.prepare("UPDATE uploads SET state='retired' WHERE tenant=? AND id=?")
    .bind(tenant, id).run();
  if ((await read(env, tenant, id))?.state !== 'retired') throw Error('Missing reservation');
  await env.R2.delete(key);
}
```

## List, retrieve and recover

- Query D1 by tenant and ready state. Page by the ordered pair `(created_at, id)` with a bounded limit. Check the current row and object on download. Withhold missing or inconsistent content.
- Retry a lost acknowledgement with the same validated bytes. If the conditional write returns null, the subsequent metadata check distinguishes replay from conflict. A changed file needs a new reservation.
- Retire metadata before cleanup. Keep tombstones and reconcile leftover objects after in-flight writes settle. A delayed writer can leave an orphan even after deletion. Never recycle IDs.
- Track reservation age, retry attempts and cleanup results in the job ledger. Reconcile stale pending rows against active transfers and verified metadata before retiring them.

## Show progress in React

Use the shared `@theme.tools/ui` controls with Uppy Core. Create one uploader per mounted scope and remove listeners and destroy the instance on cleanup. Match allowed types, file count and size to server policy.

Use XHR Upload with `formData: false` for a raw body and resolve the endpoint from the reservation. Keep the file-to-reservation mapping until confirmation. Check the response body against the receipt schema and expected ID. Announce transferring, verifying, saved or retryable failure through a status region.

## Resume larger transfers

- Choose one protocol. Uppy Tus needs a compatible server that persists offsets. After interruption obtain the current offset from the server before continuing.
- For an S3 multipart integration, explicitly configure Uppy’s multipart selection and the matching server operations. Persist the upload ID, ordered part numbers and ETags. Respect R2 part limits and verify completion.
- Use a separate large-object ledger and streaming integrity checks. The bounded helper and its D1 size constraint apply only to single-part files.
- On cancel, reconcile provider state, abort unfinished transfers and verify the bucket’s incomplete-upload lifecycle policy. Test interrupted, repeated, conflicting, missing and retired operations.

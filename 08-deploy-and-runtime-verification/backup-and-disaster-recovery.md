---
name: "Backup and Disaster Recovery"
version: "2.0.0"
updated: "2026-12-14"
description: "Plan consistent backups, rehearse restoration in isolation and measure recovery before routing traffic."
---

# Backup and disaster recovery

## Define the recovery contract

Name the incident owner, dependency order and maximum tolerable data loss (RPO) and downtime (RTO). Inventory every durable store and external effect. Decide which caches can be rebuilt. Record a shared recovery point using a write pause or a replayable operation log.

Keep an independently protected copy with a trusted inventory. Record the release, schema, snapshot time, source resource IDs, file lengths, SHA-256 digests and tool versions. Keep private data out of logs and source control.

## Capture the recovery set

- **D1**. Record a Time Travel bookmark and verify the plan window. Cloudflare documents seven days on Free and thirty on Paid. Export a portable SQL copy separately and test its schema compatibility.
- **KV**. Follow every list cursor until `list_complete` even after an empty page. Preserve binary values, metadata and absolute expiration. Reconcile concurrent writes and propagation delays. Skip expired entries on restore.
- **R2**. Copy object bytes with their keys, content metadata and checksums to independent storage. Follow all pages. A manifest alone cannot recreate the objects.
- **Configuration**. Preserve the release configuration, binding names, DNS zone export, proxy settings, schedules and routing. Reference the approved provisioning process for protected settings.
- **Source**. Archive the exact revision, lockfiles, build instructions and deployable artifact. Include migration history and a compatibility map.
- **Additional stores**. Capture queues, workflow checkpoints, durable state and external databases as applicable. Confirm successful native backups for Coolify databases. Record how to reconcile in-flight work.

For an approved D1 export, verify the configured environment and binding before using the project’s pinned Wrangler in an isolated backup directory. Use a new output path per run.

```bash
npx --no-install wrangler d1 export DB --remote --env production --output ./database.sql
```

## Schedule and retention

Run the backup job on an approved scheduler. Use Cron Triggers for monitoring missed or incomplete runs under the fleet’s monitoring-only policy. Verify the completed backup and alert on age, missing components, unusual size or failed restore drills.

Keep separate immutable paths per revision and capture time. Define daily, weekly and monthly retention against the agreed recovery window. Apply holds before expiration. Preserve the last verified recovery set until a replacement passes a drill.

## Verify a small recovery fixture

Use Node 24 with a trusted manifest stored independently of the restored bytes. This example expects five nonempty bundles, with one manifest row per bundle. Extend the required names for extra stores. Stream large files into a hash in the production verifier.

```js
import { createHash } from 'node:crypto';

export function verifyCopy(manifest, restored) {
  const required = new Set(['db', 'kv', 'objects', 'config', 'source']);
  if (!Array.isArray(manifest) || manifest.length !== required.size ||
      !(restored instanceof Map) || restored.size !== required.size) throw Error('Incomplete set');
  for (const { name, bytes, sha256 } of manifest) {
    if (!required.delete(name)) throw Error('Duplicate or unknown bundle');
    const body = restored.get(name);
    if (!(body instanceof Uint8Array) || !body.length || body.byteLength !== bytes ||
        createHash('sha256').update(body).digest('hex') !== sha256) throw Error('Mismatch: ' + name);
  }
}

export function checkSqlite(db) {
  const rows = db.prepare('PRAGMA integrity_check').all();
  if (rows.length !== 1 || rows[0].integrity_check !== 'ok' ||
      db.prepare('PRAGMA foreign_key_check').get()) throw Error('Database check failed');
}

export function timing({ point, incident, verified, rpo, rto }) {
  if (![point, incident, verified, rpo, rto].every(n => Number.isSafeInteger(n) && n >= 0)) {
    throw Error('Invalid recovery measurement');
  }
  const lost = incident - point;
  const elapsed = verified - incident;
  if (lost < 0 || elapsed < 0 || lost > rpo || elapsed > rto) throw Error('Recovery target missed');
  return { lost, elapsed };
}
```

Use epoch milliseconds for timestamps and milliseconds for durations. Measure through verified service recovery. Use the latest consistent recovered point at or before the incident. Include the effects of replay in the reported data gap.

## Rehearse before cutover

1. Preserve the incident state. Confirm the target environment and isolate all outbound effects. Keep production writers and scheduled processing under the incident owner’s control.
2. Validate backup bytes before import. Restore into fresh isolated resources. Run the SQLite checks against a local import and separately test D1 behavior on the intended platform.
3. Compare schema, row counts, relationships, representative records and business totals. Read back restored objects and KV metadata. Test an expired entry and a missing object.
4. Deploy the compatible artifact to the isolated target. Check bindings, DNS, readiness and a synthetic user journey. Reconcile pending operations before enabling consumers.
5. Record outcomes and timing. Obtain cutover authority, switch traffic under the release lease and verify serving identity and user outcomes. Keep a tested reversal path.
6. If checks fail, stop promotion, retain evidence and escalate. Rolling back Worker code cannot reverse data changes. Time Travel on a live database is a separate incident decision.

## Acceptance record

Store the run ID, owner, common recovery point, recovered revision, verification results, measured loss and downtime, unresolved gaps and next drill date. Confirm actual provider tool availability and output before relying on an integration. A successful export alone does not prove recoverability.

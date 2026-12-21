---
name: "CF Auto-Provision"
description: "Plan and reconcile Worker, storage, domain and integration resources with scoped credentials and verified rollback."
updated: "2026-12-21"
---

# CF Auto-Provision

## Establish ownership

- Start from the authorized ProjectSites.dev project and existing deployment configuration. Resolve the exact account, zone, environment, hostname and release owner.
- Use authenticated Wrangler, the scoped REST API or an available Cloudflare MCP capability. Inspect its actual input schema before issuing a write.
- Inventory all result pages. Match resource IDs to project records. A name match alone cannot authorize adoption, replacement or deletion.
- Save a plan with current IDs, intended changes, dependencies, rollback owner and redacted evidence. Recheck drift under the release lock before applying it.
- Derive a readable slug by replacing domain dots with hyphens. Check collisions such as `api.example.com` and `api-example.com`. Persist the chosen mapping.

## Select resources by need

| Project | Starting point | Add when justified |
| --- | --- | --- |
| Marketing | Worker and built assets | D1 for submissions and R2 for uploaded media |
| SaaS | Worker, auth and D1 | Durable Objects for coordination, KV for stale-tolerant reads |
| API | Worker and per-location abuse controls | Durable quotas, queues and object storage per contract |

Create schedules only for a defined job with a retry policy, owner and monitoring. Resolve feature flags through the shared registry and keep experimental features disabled initially.

## Reconcile storage

Run the repository’s pinned Wrangler in the intended account. These are independent create operations for confirmed missing resources. Inspect each result and persist its ID before continuing. On an ambiguous timeout, list and reconcile before retrying.

```bash
pnpm exec wrangler d1 create app-example-com
pnpm exec wrangler kv namespace create CACHE
pnpm exec wrangler r2 bucket create app-example-com-media
```

- Bind `DB` in `d1_databases` with the returned database name and ID. Bind `CACHE` in `kv_namespaces` with its namespace ID and `MEDIA` in `r2_buckets` with its bucket name. Check each environment separately.
- Generate and review migration SQL. Check `pnpm exec wrangler d1 migrations list DB --local`, then `pnpm exec wrangler d1 migrations apply DB --local`. Test before applying remotely.
- For an authorized migration, confirm target, backup and compatibility with the previous release. Repeat list and apply with `--remote` replacing `--local`. Verify migration history and a scoped read.
- Enable read replication only when needed. Use [D1 Sessions](https://developers.cloudflare.com/d1/best-practices/read-replication/) with bookmarks for sequential consistency.
- [KV](https://developers.cloudflare.com/kv/concepts/how-kv-works/) tolerates stale reads. Keep strict admission in an authoritative store. Worker rate limit bindings count per location.

## Configure a Worker origin

Use this minimal `wrangler.jsonc` for a Worker serving as the origin of an owned hostname. Substitute verified values and the tested compatibility date. Add only reconciled bindings. Build the Vite output into the configured asset directory.

```jsonc
{
  "name": "app-example-com",
  "main": "src/index.ts",
  "compatibility_date": "2026-06-01",
  "workers_dev": false,
  "preview_urls": false,
  "routes": [{ "pattern": "app.example.com", "custom_domain": true }],
  "assets": { "directory": "./public", "binding": "ASSETS" }
}
```

A [Custom Domain](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/) manages DNS and certificates. Resolve existing records before cutover. Use a [Route](https://developers.cloudflare.com/workers/configuration/routing/routes/) on an existing proxied origin instead when the Worker intercepts requests. See `multi-tenant-subdomain-provisioning.md` for customer domains.

## Limit browser uploads

Keep the bucket private. For a direct browser PUT, the [R2 dashboard CORS editor](https://developers.cloudflare.com/r2/buckets/cors/) accepts this policy array. Check the selected CLI or API format separately.

```json
[
  {
    "AllowedOrigins": ["https://app.example.com"],
    "AllowedMethods": ["PUT"],
    "AllowedHeaders": ["Content-Type"],
    "MaxAgeSeconds": 600
  }
]
```

Authorize the uploader and derive a unique tenant-scoped object key server-side. Issue a short-lived [presigned URL](https://developers.cloudflare.com/r2/api/s3/presigned-urls/) for the exact method, key and signed content type. Treat the URL as a bearer credential. Check size and contents before publication. Test denied origins and expired signatures independently.

## Reconcile integrations

- Use Better Auth by default. For existing Clerk deployments, bind environment-specific keys and verify allowed redirect origins. Keep private keys server-side.
- Reuse approved Stripe products and prices by stable IDs. Scope idempotency keys to a single operation and payload. Verify webhook signatures on raw bytes and deduplicate event processing.
- Reuse the authorized PostHog Cloud project and region. Separate ingestion configuration from management credentials. Verify consent and one synthetic event.
- Look up the Sentry project and its client keys separately. Verify a synthetic Worker event in the intended environment. Keep management credentials out of client builds.
- Store secrets via the approved secret manager or Wrangler secret input. Check the deployment effects of changes before publishing. Never print secret values or commit local credential files.

## Verify and recover

Run `pnpm exec wrangler deploy --dry-run` and inspect the entry point, assets and binding names. Follow `06-build-and-slice-loop/domain-provisioning.md` for release verification. Record the version, resource IDs and outcomes without credentials.

If verification fails, stop dependent writes. Restore compatible code and routing first. Reconcile migrations separately. Retain data and pre-existing resources. Remove only confirmed unused resources created by this run with deletion authority.

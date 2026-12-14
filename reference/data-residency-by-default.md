# Data residency implementation guide

Use the [project policy](../rules/data-residency-by-default.md). Confirm the intended jurisdiction and inventory owner before provisioning. The EU examples assume explicit approval.

## Provision and verify

- [D1 jurisdiction](https://developers.cloudflare.com/d1/configuration/data-location/) is set at creation. A location hint is insufficient.
- Inspect [D1 information](https://developers.cloudflare.com/workers/wrangler/commands/d1/) in the approved account. Match the [UUID and jurisdiction](https://developers.cloudflare.com/api/resources/d1/subresources/database/methods/get/) to each production and preview target.
- [R2 jurisdiction](https://developers.cloudflare.com/r2/reference/data-location/) is also set at creation. Check the bucket identity and jurisdiction before editing bindings.

```bash
wrangler d1 create my-db --jurisdiction eu
wrangler d1 info my-db --json
wrangler r2 bucket create my-bucket --jurisdiction eu
```

## Bind resources

Use the actual [D1 database ID](https://developers.cloudflare.com/d1/get-started/) and the [R2 jurisdiction](https://developers.cloudflare.com/r2/reference/data-location/) in each applicable [Wrangler environment](https://developers.cloudflare.com/workers/wrangler/environments/).

```toml
[[d1_databases]]
binding = "DB"
database_name = "my-db"
database_id = "11111111-1111-4111-8111-111111111111"

[[r2_buckets]]
binding = "STORAGE"
bucket_name = "my-bucket"
jurisdiction = "eu"
```

Use a [restricted Durable Object namespace](https://developers.cloudflare.com/durable-objects/reference/data-location/) for all associated identifiers. Worker placement alone cannot establish the restriction.

```ts
const namespace = env.MY_DO.jurisdiction("eu");
const stub = namespace.get(namespace.idFromName("session"));
```

## Check local declarations

Keep a reviewed local inventory at `.claude/data-residency.json`. Replace this synthetic UUID with the bound ID and refresh from provider records after changes. Exclude private inventory from version control.

```json
{
  "default": "eu",
  "d1": { "11111111-1111-4111-8111-111111111111": "eu" }
}
```

- Run `node bin/validate-data-residency.mjs --root=DIR --ci` from the skills checkout with dependencies installed.
- Supply exactly one Wrangler TOML, JSONC or JSON file in DIR. The check inspects root and named environments.
- `--jurisdiction=eu` or `--jurisdiction=us` overrides the project default. An absent policy defaults to EU. Project `skip` explicitly opts out.
- A local match or skip exits 0. Findings exit 1. Invalid inputs exit 2. No provider account, inventory freshness, Durable Object or legal check runs.
- Preview missing R2 TOML declarations with `--dry-run`. For plain array headers and named buckets, `--fix` prompts before writing. In CI also supply the explicitly approved jurisdiction.
- Review mismatches, unsupported edits and missing inventory manually. Never infer D1 placement from a binding field.

## Migration review

- For an existing resource in the wrong jurisdiction, pause changes and agree on an authorized migration and rollback plan.
- Review [D1 export and import](https://developers.cloudflare.com/d1/best-practices/import-export-data/) limits, remote source identity, write consistency and handling of exports.
- Verify the destination jurisdiction, data integrity and application behavior before switching bindings. Retain rollback access until approved retirement.

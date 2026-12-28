## Decision

Use exact Worker Custom Domains for owned origins. Separate proxied routes and SaaS fallback routing. Require scoped access, explicit release authority and rollback records. Preserve the global key quarantine.

## Tenant isolation

Reserve the canonical host before remote creation. Bind every asynchronous result to an immutable claim, provider ID, tenant and revision. Active rows need independent proof, current provider statuses and a successful restricted probe. Expired evidence disables lookup. Release the reservation only after cleanup.

## Verification limits

Parse the JSON and TOML examples, run Wrangler dry runs in temporary directories and execute the SQL on SQLite. These checks cannot demonstrate production edge behavior, plan entitlements, certificate issuance or D1 network consistency.

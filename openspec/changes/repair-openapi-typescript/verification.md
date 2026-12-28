# OpenAPI TypeScript verification

## Research and scope

- Followed [OpenAPI 3.0 parameter precedence](https://spec.openapis.org/oas/v3.0.4.html#parameter-object) for operation overrides by location and name. Used [OpenAPI 3.1 components](https://spec.openapis.org/oas/v3.1.1.html#components-object) to resolve local schemas, parameters, request bodies and responses. References to other files are outside the local resolver.
- Checked [TypeScript class syntax](https://www.typescriptlang.org/docs/handbook/2/classes.html) and [intersection types](https://www.typescriptlang.org/docs/handbook/2/objects.html#intersection-types) for method declarations and composed schemas. Map component references to the same allocated identifiers as declarations, preserving original property strings.
- Applied [path component encoding](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent) independently to each placeholder and retained [URLSearchParams](https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams) for query values.
- The local Square snapshot references AppFeeAllocation and CurrencyExchange without defining them. [Square’s payment reference](https://developer.squareup.com/reference/square/objects/payment) describes the exchange field but provides insufficient evidence for the snapshot’s exact shape. Retained unknown at the five use sites with the unresolved names documented.

## Migration and checks

- The original Bitwarden client failed with TS1068 at the first method separator. The new local fixture also failed before repairs. Generated output now compiles without suppressions.
- Migrated the original local snapshots for Bitwarden, GitHub, OpenAI, PostHog, Resend, Square, Stripe and Twilio. Reused existing schema declarations and operation order. Removed 326 redundant self aliases. Recovered missing path inputs from the existing URL templates, adding a net 3,888 string arguments. Checked all 4,232 methods against the original counts, HTTP verbs and template substitution counts.
- `tsc --noEmit --strict --target es2022 --module nodenext skills/*/{client,types}.ts` passed with TypeScript 7.0.2 across all 16 files.
- `node --test bin/forge-skill-from-openapi.test.mjs` passed both tests. The generated fixture verifies duplicate and reserved names, literal path punctuation, query overrides and false JSON bodies. The second test compiles and invokes all snapshot methods against mocked fetch with a base URL override.
- `openspec validate repair-openapi-typescript --strict` and scoped `git diff --check` passed.

## Limits

The original OpenAPI inputs were absent. No live APIs were called. Existing snapshots cannot recover missing query metadata or response shapes absent from all local files. These are JSON client scaffolds. Per-service authentication, non-JSON transports, advanced parameter serialization and live endpoint compatibility have not been verified. Scope covered TypeScript generation and the existing client and type snapshots, excluding MCP runtime generation and service-specific operational guidance.

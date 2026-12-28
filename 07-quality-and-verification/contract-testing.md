---
name: "Contract Testing"
version: "2.0.0"
updated: "2026-12-21"
description: "Check Zod wire contracts against running Hono APIs, including consumer compatibility and error responses."
---

# Contract Testing

## Core Pattern

- Zod = source of truth (see 05/api-design)
- Contract tests verify live endpoints conform at runtime
- No mocks — hit the real API, validate the real response

```
Define Zod schema → fetch live endpoint → z.parse(response) → fail on mismatch
```

## TypeScript Contract Changes

1. Record the project root, effective tsconfig, compiler version and semantic backend. Confirm the backend includes the changed files and the current revision. Refresh stale indexes before relying on references.
2. Resolve the declaration, signature, references and rename locations with the TypeScript language service, a compatible Serena backend, or a TypeScript-aware migration. Use ripgrep for text and ast-grep for syntax. Check package exports, conditional entry points, tests and consumers independently. An unsupported reference query provides no absence evidence.
3. Decide which public exports, object keys, serialized fields, persisted data and string references must keep their names. Use compiler-assisted renames for symbols and explicit migrations for wire or storage changes.
4. Add compile-only assertions to the actual typecheck input. For Hono RPC, infer the client from the constructed app and check required request fields and status-specific responses. Prove the assertion reacts to drift with a failing fixture, then verify the restored candidate.
5. Pair compile checks with relevant runtime validation. Test malformed external inputs and preserved authorization behavior. Include clean packed-consumer checks when changing published exports or declarations.

When the installed shared testing package exposes `theme-ts-references`, run
`pnpm exec theme-ts-references <tsconfig> <file> <line> <column>` for references.
Recent qualified builds include the SHA-256 of the compiler-decoded UTF-8
text for each file in the report. Compare those digests before reusing a
saved report and rerun the query when a fingerprint is absent or changed.

Add `--rename-locations` to preview a rename and save the JSON output. Before
applying those edits, repeat the same project, file, line, and column query
with `--check-rename <preview.json>` on builds that support it. If the verifier
rejects the preview, regenerate it and review the new edit list. On older
builds, rerun the query and compare the compiler, source digests, and full
edit list. Keep the compiler's prefix and suffix text so shorthand properties
and aliases retain their intended names. Typecheck the edited projects and
verify affected package exports.

A ts-morph default rename can compile while changing a shorthand object key
and removing the original direct export. For an implementation-only rename,
review `usePrefixAndSuffixText: true` edits for explicit keys and export
aliases. Keep string renaming disabled unless the migration owns those values.
Compare runtime keys, imports through existing aliases, and stored string
values with the original, then run the consumer's compiler.
[ts-morph renaming](https://ts-morph.com/manipulation/renaming)

For project references, choose the consuming or declaring TSConfig that
contains the symbol's actual scope. Supported builds follow authored sources
when source redirects are enabled and reject previews targeting generated
declarations. Query a consumer import to rename its local alias. Query the
authored library declaration to prepare a change to the exported symbol and
check each affected consumer independently. Rebuild referenced projects
after applying a rename.

[TypeScript language service](https://github.com/microsoft/TypeScript/wiki/Using-the-Language-Service-API) · [Hono RPC](https://hono.dev/docs/guides/rpc)

## Drizzle and Zod

Check the installed version. Current [Drizzle v1 integrations](https://orm.drizzle.team/docs/zod) expose schema helpers through `drizzle-orm/zod`. Keep tables server-side. Derive storage validators there and publish only intentional wire fields.

```typescript
import { createSelectSchema } from 'drizzle-orm/zod';
import { z } from 'zod';
import { users } from './tables';

export const UserRow = createSelectSchema(users);
export type User = z.infer<typeof UserRow>;
export const CreateUser = z.strictObject({ email: z.email() });
export const PublicUser = z.strictObject({ id: z.string(), createdAt: z.iso.datetime().nullable() });
```

Serialize timestamps explicitly. Set roles and tenant identity server-side. Test rejection of extra privileged properties and unexpected response fields. Share wire schemas with React clients without importing database code.

## Contract runner

Use an approved isolated running server for this example. Adapt the path and success schema to its published contract. Verify the actual deployed revision separately.

```typescript
import { expect, test } from 'vitest';
import { z } from 'zod';

const Health = z.strictObject({ status: z.literal('ok'), version: z.string().trim().min(1) });

test('health returns the expected contract', async () => {
  const response = await fetch('http://127.0.0.1:8787/api/health', {
    redirect: 'error', signal: AbortSignal.timeout(5000),
  });
  expect(response.status).toBe(200);
  expect(response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase()).toBe('application/json');
  Health.parse(await response.json());
});
```

## Verification

- Exercise success, validation, denied access and missing resources. Validate exact statuses, error envelopes and pagination boundaries. Check empty responses such as 204 without parsing JSON.
- Test the running candidate before release. After authorized deployment, repeat safe read-only probes against the confirmed origin. Record the revision and response shape without private payloads.
- Reserve writes for isolated authorized fixtures with cleanup. Mocks can exercise failure branches but cannot prove a deployed contract.

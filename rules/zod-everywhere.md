---
last_reviewed: 2026-06-29
superseded_by: null
name: "zod-everywhere"
priority: 2
pack: "backend"
triggers:
  - "zod"
  - "validation"
---

# Zod Everywhere

Validate untrusted input at each runtime boundary and use the parsed output inside the application.

## The boundaries

- Check environment values, flags, manifests, API requests, external responses, forms, queues, storage reads and tool results.
- Verify signed inputs using the provider representation before validating application data. Check authorization separately.
- Reject malformed input without forwarding raw validation diagnostics. Use async parsing when refinements require it.

## Infer, never duplicate

```ts
import { z } from 'zod';

export const CreateSiteSchema = z.strictObject({
  slug: z.string().regex(/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/),
  template: z.enum(['saas', 'nonprofit', 'local', 'portfolio']),
});

export type CreateSiteInput = z.input<typeof CreateSiteSchema>;
export type CreateSite = z.infer<typeof CreateSiteSchema>;
```

- Derive tenant identity from authorized server context. Validate hostname ownership separately when binding domains.
- Use an explicit unknown-field policy for vendor payloads. Never forward unchecked extra keys into a write.
- Test empty, malformed, boundary-length and unexpected fields. Validate the server’s final object after applying a partial update.

## Zod 4 idioms

- Use top-level formats such as `z.uuid()`, `z.email()` and `z.iso.datetime()` where applicable.
- Defaults can populate omitted optional fields. Keep PATCH schemas free of creation defaults and distinguish omission from explicit null.
- Prefer `safeParse` for expected failures. Use `parse` when a thrown validation error is handled deliberately.

- Map `error.issues` to approved field messages. Use `z.treeifyError` for nested structures and `z.flattenError` for shallow forms.

## Front-end + back-end parity

Use one shared input schema for processed form fields. Validate in the browser for feedback and again on the server before use.
Associate specific errors with their fields, set `aria-invalid` on invalid inputs and provide a navigable summary. Avoid relying on color or icons alone.
Keep privileged refinements and access checks server-side.

## Type-safety baseline

Use strict TypeScript with `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`. Distinguish `z.input` from `z.output` for transformations.
Avoid unchecked assertions at I/O boundaries.

## Zod as the OpenAPI + boundary SSOT

Use Zod 4 JSON Schema generation for representable contracts. Choose the correct input or output view and check unsupported transformations.
For [Hono APIs](hono-api.md), generate OpenAPI from the same contracts and test parity with the running handlers.

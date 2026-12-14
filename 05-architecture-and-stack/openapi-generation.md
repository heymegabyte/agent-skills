---
name: "OpenAPI Generation"
description: "Generate OpenAPI 3.1 from Hono route metadata and Zod 4 components. Exercise matching list and create operations and check generated clients."
updated: "2026-12-14"
---

# Generate an OpenAPI document from Hono

## Confirm the installed adapters

- Use `hono-openapi` for route descriptions and `@asteasolutions/zod-to-openapi` for components in new work. Keep a working legacy `@hono/zod-openapi` router until a deliberate migration passes compatibility checks.
- The example targets Hono 4.13.26, `hono-openapi` 1.6.0, `@hono/zod-validator` 0.9.1, Zod 4.6.7, `@asteasolutions/zod-to-openapi` 9.2.0 and `@hono/swagger-ui` 0.6.3. Pin compatible peers in the consumer lockfile.
- Check exports before updating. The cited `hono-openapi` version exposes `openAPIRouteHandler` and declares a Hono 4 peer range. Resolve peer conflicts before generating artifacts.
- Use the companion [pagination module](api-design-and-documentation.md) as `page.ts`. The examples use TypeScript with explicit source extensions for Node's type stripping.

## Define operation metadata

Save as `contract.ts`. Route templates use the same components as the runtime. Keep the version prefix at the mounting boundary.

```ts
import type { DescribeRouteOptions } from 'hono-openapi';

export const basePath = '/api/v1';
function json(name: string) {
  return { 'application/json': { schema: { $ref: '#/components/schemas/' + name } } };
}
function response(description: string, schema = 'ApiError') {
  return { description, content: json(schema) };
}
export function collectionContract(method: 'get' | 'post'): DescribeRouteOptions {
  const errors = {
    400: response('Invalid request'),
    500: response('Unexpected failure'),
  };
  if (method === 'get') return {
    operationId: 'listItems',
    parameters: [
      { in: 'query', name: 'limit', schema: { $ref: '#/components/schemas/PageLimit' } },
      { in: 'query', name: 'cursor', schema: { $ref: '#/components/schemas/PageCursor' } },
    ],
    responses: { ...errors, 200: response('Ordered items', 'ItemPage') },
  };
  return {
    operationId: 'createItem',
    requestBody: { required: true, content: json('NewItem') },
    responses: {
      ...errors, 201: response('Created item', 'CreatedItem'),
      409: response('Name already used'), 415: response('Expected JSON'),
    },
  };
}
```

## Register handlers and schemas

Save as `api.ts`. This isolated fixture accepts a synthetic store for one workspace. The store must return `null` only for a duplicate name and throw on an unexpected write failure. Install the product's access controls before registering real data routes.

```typescript
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { zValidator } from '@hono/zod-validator';
import { swaggerUI } from '@hono/swagger-ui';
import { describeRoute, openAPIRouteHandler } from 'hono-openapi';
import { extendZodWithOpenApi, OpenApiGeneratorV31 } from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';
import { listPage, type Item, type ReadRows } from './page.ts';
import { basePath, collectionContract } from './contract.ts';

extendZodWithOpenApi(z);
const limit = z.string().regex(/^(?:[1-9]|[1-9][0-9]|100)$/).openapi('PageLimit', { default: '20' });
const cursor = z.string().regex(/^[1-9][0-9]{0,15}$/)
  .refine(value => Number.isSafeInteger(Number(value)))
  .openapi('PageCursor', { description: 'Positive decimal ID up to 9007199254740991' });
const query = z.object({ limit: limit.default('20'), cursor: cursor.optional() });
const name = z.string().min(1).max(100).regex(/\S/);
const input = z.strictObject({ name }).openapi('NewItem');
const item = z.strictObject({ id: z.int().positive(), name }).openapi('Item');
const page = z.strictObject({
  data: z.array(item), hasMore: z.boolean(), cursor: cursor.optional(),
}).openapi('ItemPage');
const created = z.strictObject({ data: item }).openapi('CreatedItem');
const failure = z.strictObject({ error: z.string(), code: z.string() }).openapi('ApiError');
const generated = new OpenApiGeneratorV31(
  [limit, cursor, input, item, page, created, failure],
).generateComponents();
const components = z.object({
  schemas: z.record(z.string(), z.looseObject({})),
}).parse(generated.components);
const invalid = { error: 'Invalid request', code: 'VALIDATION_ERROR' };

export function buildApi(read: ReadRows, create: (name: string) => Promise<Item | null>) {
  const api = new Hono()
    .get('/items', describeRoute(collectionContract('get')),
      zValidator('query', query, (r, c) => {
        if (!r.success) return c.json(invalid, 400);
      }),
      async c => {
        const q = c.req.valid('query');
        const result = await listPage(read, 'demo', Number(q.limit), q.cursor);
        return c.json(page.parse(result), 200);
      })
    .post('/items', describeRoute(collectionContract('post')),
      async (c, next) => {
        const type = c.req.header('content-type')?.split(';')[0]?.trim().toLowerCase();
        if (type !== 'application/json')
          return c.json({ error: 'Expected JSON', code: 'MEDIA_TYPE' }, 415);
        await next();
      },
      zValidator('json', input, (r, c) => {
        if (!r.success) return c.json(invalid, 400);
      }),
      async c => {
        const data = await create(c.req.valid('json').name);
        if (!data) return c.json({ error: 'Name already used', code: 'CONFLICT' }, 409);
        return c.json(created.parse({ data }), 201);
      });
  const app = new Hono().route(basePath, api);
  app.onError((error, c) => {
    if (error instanceof HTTPException && error.status === 400) return c.json(invalid, 400);
    return c.json({ error: 'Unexpected failure', code: 'INTERNAL_ERROR' }, 500);
  });
  app.notFound(c => c.json({ error: 'Missing route', code: 'NOT_FOUND' }, 404));
  const doc = basePath + '/doc';
  const ui = basePath + '/ui';
  app.get(doc, openAPIRouteHandler(app, {
    documentation: {
      openapi: '3.1.0', info: { title: 'Items', version: '1.0.0' }, components,
    },
    exclude: [doc, ui],
  }));
  app.get(ui, swaggerUI({ url: doc }));
  return app;
}
export type AppType = ReturnType<typeof buildApi>;
```

## Verify the served document

- The component adapter validates the schema map shape and keeps each generated schema object intact. Add an independent OpenAPI 3.1 validator to check schema semantics.

- Use `app.request` with a synthetic store. Compare `GET /api/v1/doc` with actual GET and POST behavior on `/api/v1/items`. Confirm the default limit is 20, the cursor advances and the final page omits it.
- Resolve every component reference and require unique operation IDs. Test invalid queries, missing or malformed JSON, unsupported media, conflicts and failed storage. Confirm status, content type and envelope.
- Refinements can exceed schema vocabulary. Test out-of-range cursor values independently. Compare changes against the last released document and regenerate on an intentional contract change.
- Use `/api/v1/ui` only where approved. Respect content policy and restrict interactive execution against production. Validate the document apart from the UI.

## Access and versioning

- Register the real authentication scheme under `components.securitySchemes` and reference it by name on protected operations. Match middleware behavior and document its 401, 403 and 429 responses where applicable.
- Use `security: []` for an intentionally public operation overriding a global requirement. Documentation metadata cannot enforce access. Exercise permitted and denied cases separately.
- Build separate version routers and generate from the matching route set. Exclude unrelated versions from each document. Keep the server URL at the origin when generated paths already include the prefix.

## Client generation

- Use `hc<AppType>` for a compatible same-repository client. For external consumers save the validated document as `openapi.json`. Use a locked toolchain and inspect its TypeScript peers independently.
- Run `pnpm exec openapi-typescript ./openapi.json -o ./schema.d.ts` with the installed generator. This produces declarations. Use `openapi-fetch` with the generated paths for typed requests.
- Exercise the generated client against local fixtures, including error responses. Check the consumer's compiler and bundler before publishing. Keep an older generator isolated if its peers conflict with the application's compiler.

The generator fixture used `openapi-typescript` 7.13.0 with its TypeScript 5 peer and `openapi-fetch` 0.17.0. Keep the application compiler independent. The query values in this document are decimal strings.

```typescript
import createClient from 'openapi-fetch';
import type { paths } from './schema.js';

export function itemClient(baseUrl: string, fetcher: (request: Request) => Promise<Response>) {
  const client = createClient<paths>({ baseUrl, fetch: fetcher });
  return {
    list: (limit = '20', cursor?: string) =>
      client.GET('/api/v1/items', { params: { query: { limit, cursor } } }),
    create: (name: string) => client.POST('/api/v1/items', { body: { name } }),
  };
}
```

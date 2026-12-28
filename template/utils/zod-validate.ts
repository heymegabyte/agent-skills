/**
 * zod-validate.ts — Zod boundary validation helpers for CF Workers + Node
 *
 * REQUIRED: zod in project package.json (`npm i zod` or `bun add zod`).
 *
 * Per [[zod-everywhere]]: every runtime boundary — env, API in/out, params,
 * forms, webhooks, queues, DO messages, AI outputs — passes through a
 * typed Zod schema. This module provides four standard helpers that cover
 * the most common Worker boundary patterns.
 *
 * Zero extra dependencies beyond `zod` itself. Workers-compatible.
 *
 * @module zod-validate
 */

import { ZodError, z, type ZodTypeAny } from 'zod';

// ---------------------------------------------------------------------------
// Error types
// ---------------------------------------------------------------------------

/**
 * Thrown when `validateRequest` cannot parse the incoming request body/params.
 * Carries the Zod `ZodError` as `cause` and the schema name for diagnostics.
 *
 * @example
 *   // Caught in a Hono error handler
 *   if (err instanceof RequestValidationError) {
 *     return c.json({ error: 'invalid_request' }, 400);
 *   }
 */
export class RequestValidationError extends Error {
  readonly schemaName: string;
  readonly zodError: ZodError;
  readonly source: 'body' | 'query' | 'params';

  constructor(schemaName: string, zodError: ZodError, source: RequestValidationError['source']) {
    super(`RequestValidationError [${schemaName}] (${source}): invalid input`, { cause: zodError });
    this.name = 'RequestValidationError';
    this.schemaName = schemaName;
    this.zodError = zodError;
    this.source = source;
  }
}

/**
 * Thrown when `validateResponse` detects that outgoing data does not match
 * the declared schema. Prevents type-unsafe payloads from escaping a handler.
 *
 * @example
 *   // Caught and converted to a 500 in production
 *   if (err instanceof ResponseValidationError) {
 *     console.error('Schema mismatch in response:', err.message);
 *     return c.json({ error: 'internal_error' }, 500);
 *   }
 */
export class ResponseValidationError extends Error {
  readonly schemaName: string;
  readonly zodError: ZodError;

  constructor(schemaName: string, zodError: ZodError) {
    super(`ResponseValidationError [${schemaName}]: invalid response`, { cause: zodError });
    this.name = 'ResponseValidationError';
    this.schemaName = schemaName;
    this.zodError = zodError;
  }
}

/**
 * Thrown at module init when `validateEnv` fails.
 * Triggers a loud fast-fail before any request is processed.
 *
 * @example
 *   // At Worker top-level — crash before accepting requests
 *   const env = validateEnv(EnvSchema, rawEnv);
 *   // throws EnvValidationError if DATABASE_URL is missing
 */
export class EnvValidationError extends Error {
  readonly schemaName: string;
  readonly zodError: ZodError;

  constructor(schemaName: string, zodError: ZodError) {
    const fields = zodError.issues.slice(0, 8).map((issue) => {
      const key = issue.path[0];
      return typeof key === 'string' && /^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(key) ? key : 'binding';
    });
    super(`EnvValidationError [${schemaName}]: invalid bindings ${fields.join(', ')}`, {
      cause: zodError,
    });
    this.name = 'EnvValidationError';
    this.schemaName = schemaName;
    this.zodError = zodError;
  }
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Discriminated-union result from `safeBoundary`. */
export type BoundaryResult<T> =
  { success: true; data: T; error: null } | { success: false; data: null; error: ZodError };

export interface SafeBoundaryOptions {
  /**
   * When `true`, log the issue count to `console.error` before returning the
   * failure branch. Custom issue messages may contain input and are omitted.
   * Default: false.
   */
  logErrors?: boolean;
}

export interface ValidateRequestOptions {
  /**
   * Override the schema name shown in error messages.
   * Use a static label. Defaults to the schema class name or "schema".
   */
  schemaName?: string;
  /**
   * Select a decoded query key, including the empty key. Missing keys yield
   * null, single values yield strings and repeated keys yield ordered arrays.
   * Omit this option to validate the entire query map.
   */
  queryKey?: string;
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function getSchemaName(schema: ZodTypeAny, override?: string): string {
  return override || schema.constructor.name || 'schema';
}

function queryInput(url: string, key?: string): unknown {
  const params = new URL(url).searchParams;
  if (key !== undefined) {
    const values = params.getAll(key);
    return values.length > 1 ? values : (values[0] ?? null);
  }

  const fields = new Map<string, string | string[]>();
  for (const [name, value] of params) {
    const previous = fields.get(name);
    if (previous === undefined) fields.set(name, value);
    else if (typeof previous === 'string') fields.set(name, [previous, value]);
    else previous.push(value);
  }
  return Object.fromEntries(fields);
}

// ---------------------------------------------------------------------------
// safeBoundary
// ---------------------------------------------------------------------------

/**
 * Thin wrapper around `schema.safeParse` that returns a discriminated-union
 * result with a typed `data` field on success and a `ZodError` on failure.
 *
 * Use synchronous schemas here, in validateEnv and in validateResponse.
 * Programmer errors thrown by a custom transform still propagate.
 *
 * @example
 *   const result = safeBoundary(UserSchema, unknownPayload);
 *   if (!result.success) {
 *     return Response.json({ error: 'invalid_input' }, { status: 400 });
 *   }
 *   // result.data is typed as z.infer<typeof UserSchema>
 */
export function safeBoundary<S extends ZodTypeAny>(
  schema: S,
  input: unknown,
  options: SafeBoundaryOptions = {},
): BoundaryResult<z.infer<S>> {
  const result = schema.safeParse(input);
  if (result.success) {
    return { success: true, data: result.data, error: null };
  }
  if (options.logErrors) {
    console.error('[safeBoundary] validation failed', { issues: result.error.issues.length });
  }
  return { success: false, data: null, error: result.error };
}

// ---------------------------------------------------------------------------
// validateRequest
// ---------------------------------------------------------------------------

/**
 * Parse and validate incoming request data against a Zod schema.
 *
 * Routing logic per HTTP method:
 *  - POST / PUT / PATCH → parse JSON body
 *  - GET / DELETE / HEAD → parse `URLSearchParams` from `request.url`
 *  - Other methods → validate a supplied JSON body, otherwise parse the query
 *
 * Includes asynchronous refinements and transforms. A malformed body
 * cannot be replaced by query parameters.
 *
 * @throws {RequestValidationError} when parsing fails.
 *
 * @example
 *   // In a Hono handler:
 *   const body = await validateRequest(CreatePostSchema, c.req.raw);
 *   // body is typed as z.infer<typeof CreatePostSchema>
 */
export async function validateRequest<S extends ZodTypeAny>(
  schema: S,
  request: Request,
  opts: ValidateRequestOptions = {},
): Promise<z.infer<S>> {
  const method = request.method.toUpperCase();
  const name = getSchemaName(schema, opts.schemaName);

  const useBody =
    ['POST', 'PUT', 'PATCH'].includes(method) ||
    (!['GET', 'DELETE', 'HEAD'].includes(method) && request.body !== null);
  const source = useBody ? 'body' : 'query';
  let raw: unknown;
  if (useBody) {
    try {
      raw = await request.json();
    } catch (error) {
      const message =
        error instanceof SyntaxError
          ? 'Request body is not valid JSON'
          : 'Request body could not be read';
      // Zod 4's early classic types require input on custom issues.
      const issue = { code: 'custom' as const, path: [], message, input: undefined };
      const cause = new ZodError([issue]);
      throw new RequestValidationError(name, cause, source);
    }
  } else {
    raw = queryInput(request.url, opts.queryKey);
  }

  const result = await schema.safeParseAsync(raw);
  if (!result.success) {
    throw new RequestValidationError(name, result.error, source);
  }
  return result.data;
}

// ---------------------------------------------------------------------------
// validateResponse
// ---------------------------------------------------------------------------

/**
 * Validate outgoing data against a Zod schema before serializing.
 *
 * Returns the transformed output. Ensure the schema describes values
 * supported by the endpoint serializer.
 *
 * @throws {ResponseValidationError} when `data` does not match `schema`.
 *
 * @example
 *   const safePost = validateResponse(PostResponseSchema, rawDbRow);
 *   return Response.json(safePost);
 */
export function validateResponse<S extends ZodTypeAny>(
  schema: S,
  data: unknown,
  opts: { schemaName?: string } = {},
): z.infer<S> {
  const name = getSchemaName(schema, opts.schemaName);
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new ResponseValidationError(name, result.error);
  }
  return result.data;
}

// ---------------------------------------------------------------------------
// validateEnv
// ---------------------------------------------------------------------------

/**
 * Validate a Worker `env` binding object against a Zod schema at module init.
 *
 * Call this in your Worker's `fetch` handler or module-level init so that
 * misconfigured bindings cause a loud fast-fail before any request is
 * processed, rather than a cryptic runtime error deep in a handler.
 *
 * @throws {EnvValidationError} when `env` does not match `schema`.
 *
 * @example
 *   // At the top of your Worker handler:
 *   const Env = z.object({
 *     DATABASE_URL: z.string().url(),
 *     API_SECRET: z.string().min(32),
 *   });
 *
 *   export default {
 *     fetch(req, env) {
 *       const config = validateEnv(Env, env);
 *       // config is typed as z.infer<typeof Env>
 *     }
 *   };
 */
export function validateEnv<S extends ZodTypeAny>(
  schema: S,
  env: unknown,
  opts: { schemaName?: string } = {},
): z.infer<S> {
  const name = getSchemaName(schema, opts.schemaName ?? 'WorkerEnv');
  const result = schema.safeParse(env);
  if (!result.success) {
    throw new EnvValidationError(name, result.error);
  }
  return result.data;
}

// ---------------------------------------------------------------------------
// Vitest co-located tests
// ---------------------------------------------------------------------------

// Type import.meta.vitest locally so consumers need no ambient test globals.
interface Assertion {
  not: Assertion;
  rejects: Assertion;
  toBe(value: unknown): void;
  toBeNull(): void;
  toThrow(error?: unknown): void;
  toBeInstanceOf(error: unknown): void;
  toContain(value: unknown): void;
}
const vitest = (
  import.meta as ImportMeta & {
    vitest?: {
      describe(name: string, run: () => void): void;
      it(name: string, run: () => void | Promise<void>): void;
      expect(value: unknown): Assertion;
    };
  }
).vitest;
if (vitest) {
  const { describe, it, expect } = vitest;

  // ---- safeBoundary -------------------------------------------------------

  describe('safeBoundary', () => {
    it('returns success=true with typed data on valid input', async () => {
      const schema = z.object({ name: z.string() });
      const result = safeBoundary(schema, { name: 'Alice' });
      expect(result.success).toBe(true);
      expect(result.data?.name).toBe('Alice');
      expect(result.error).toBeNull();
    });

    it('returns success=false with ZodError on invalid input', async () => {
      const schema = z.object({ age: z.number() });
      const result = safeBoundary(schema, { age: 'not-a-number' });
      expect(result.success).toBe(false);
      expect(result.data).toBeNull();
      expect(result.error).not.toBeNull();
    });

    it('does not throw — returns failure branch', async () => {
      const schema = z.string();
      expect(() => safeBoundary(schema, 99)).not.toThrow();
    });
  });

  // ---- validateRequest ----------------------------------------------------

  describe('validateRequest', () => {
    it('parses JSON body on POST', async () => {
      const schema = z.object({ title: z.string() });
      const request = new Request('https://example.com/api', {
        method: 'POST',
        body: JSON.stringify({ title: 'Hello' }),
        headers: { 'Content-Type': 'application/json' },
      });
      const result = await validateRequest(schema, request);
      expect(result.title).toBe('Hello');
    });

    it('throws RequestValidationError for invalid body', async () => {
      const schema = z.object({ count: z.number() });
      const request = new Request('https://example.com/api', {
        method: 'POST',
        body: JSON.stringify({ count: 'oops' }),
        headers: { 'Content-Type': 'application/json' },
      });
      await expect(validateRequest(schema, request)).rejects.toBeInstanceOf(RequestValidationError);
    });

    it('parses query params on GET', async () => {
      const schema = z.object({ q: z.string() });
      const request = new Request('https://example.com/search?q=test', {
        method: 'GET',
      });
      const result = await validateRequest(schema, request);
      expect(result.q).toBe('test');
    });

    it('throws RequestValidationError for non-JSON body', async () => {
      const schema = z.object({ x: z.number() });
      const request = new Request('https://example.com/api', {
        method: 'POST',
        body: 'not json',
        headers: { 'Content-Type': 'text/plain' },
      });
      await expect(validateRequest(schema, request)).rejects.toBeInstanceOf(RequestValidationError);
    });
  });

  // ---- validateResponse ---------------------------------------------------

  describe('validateResponse', () => {
    it('returns typed data on success', () => {
      const schema = z.object({ id: z.number(), name: z.string() });
      const result = validateResponse(schema, { id: 1, name: 'Post' });
      expect(result.id).toBe(1);
    });

    it('throws ResponseValidationError on schema mismatch', () => {
      const schema = z.object({ id: z.number() });
      expect(() => validateResponse(schema, { id: 'not-a-number' })).toThrow(
        ResponseValidationError,
      );
    });

    it('carries schema name in error message', () => {
      const schema = z.object({ x: z.number() });
      try {
        validateResponse(schema, { x: 'bad' }, { schemaName: 'MySchema' });
        throw new TypeError('Expected response validation to fail');
      } catch (err) {
        expect((err as ResponseValidationError).schemaName).toBe('MySchema');
      }
    });
  });

  // ---- validateEnv --------------------------------------------------------

  describe('validateEnv', () => {
    it('returns typed env on success', () => {
      const EnvSchema = z.object({ API_KEY: z.string().min(1) });
      const result = validateEnv(EnvSchema, { API_KEY: 'secret-123' });
      expect(result.API_KEY).toBe('secret-123');
    });

    it('throws EnvValidationError on missing required binding', () => {
      const EnvSchema = z.object({ DB_URL: z.string().url() });
      expect(() => validateEnv(EnvSchema, {})).toThrow(EnvValidationError);
    });

    it('includes field path in error message', () => {
      const EnvSchema = z.object({ PORT: z.number() });
      try {
        validateEnv(EnvSchema, { PORT: 'not-a-number' });
        throw new TypeError('Expected environment validation to fail');
      } catch (err) {
        expect((err as EnvValidationError).message).toContain('PORT');
      }
    });
  });
}

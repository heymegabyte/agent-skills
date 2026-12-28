/**
 * @module http
 * @description Thin, testable fetch wrapper for the Project Sites REST API.
 *
 * Design notes
 *  - The `fetch` implementation is injectable (`Runtime.fetchImpl`) so tests
 *    never touch the network.
 *  - Failures raise {@link ApiError} with a `code` the MCP layer can surface as
 *    a machine-readable `isError` payload. Nothing here swallows an error.
 *  - A missing API key fails closed with `NOT_CONFIGURED` instead of firing an
 *    unauthenticated request that would return an opaque 401.
 *  - Responses are parsed as JSON when the content type says so, as text
 *    otherwise, and are truncated so a huge HTML error page cannot flood the
 *    model's context.
 */
import { apiBaseUrl, apiKey, requestTimeoutMs } from './config.js';

/** Grouping of the dependencies a tool handler needs. */
export interface Runtime {
  /** Injectable fetch — defaults to the global. */
  fetchImpl: typeof fetch;
  /** Injectable env — defaults to `process.env`. */
  env: NodeJS.ProcessEnv;
}

/** Build a runtime that uses the real network and `process.env`. */
export const defaultRuntime = (): Runtime => ({ fetchImpl: globalThis.fetch, env: process.env });

/** Maximum characters of a text body returned to the caller. */
const MAX_TEXT = 20_000;

/** A non-2xx or transport-level failure, carrying the HTTP status when known. */
export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status?: number,
    readonly detail?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Options for one REST call. */
export interface RequestOptions {
  method?: string;
  /** Named query parameters; `undefined` and `null` values are dropped. */
  query?: Record<string, string | number | boolean | undefined | null>;
  /** JSON body. Mutually exclusive with `form`. */
  body?: unknown;
  /** Multipart body (deploy). Mutually exclusive with `body`. */
  form?: FormData;
  /** Extra headers, merged last. */
  headers?: Record<string, string>;
  /** Override the timeout for long uploads. */
  timeoutMs?: number;
}

/** Build a URL from a base, a path, and named query parameters. */
export function buildUrl(path: string, query?: RequestOptions['query'], env = process.env): string {
  const raw = apiBaseUrl(env);
  const invalid = new ApiError('INVALID_ENDPOINT', 'Expected an HTTPS origin and a local API path.');
  if (!/^https?:\/\/[^/?#\\\s@]+$/i.test(raw) || !/^\/(?!\/)/.test(path) ||
      /[#\\\s]/.test(path) || /(?:^|\/)(?:\.|%2e){1,2}(?:\/|\?|$)/i.test(path)) throw invalid;
  let base: URL;
  try { base = new URL(raw); } catch { throw invalid; }
  if (base.protocol !== 'https:' && !['localhost','127.0.0.1','[::1]'].includes(base.hostname)) throw invalid;
  const url = new URL(path, base);
  if (url.origin !== base.origin) throw invalid;
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined || value === null) continue;
    url.searchParams.set(key, String(value));
  }
  return url.toString();
}

/**
 * Perform one authenticated API call and return the decoded body.
 *
 * @throws {ApiError} `NOT_CONFIGURED` when no key is set, `HTTP_<status>` for a
 *   non-2xx response, `TIMEOUT` when the request exceeds its budget, and
 *   `NETWORK` for any other transport failure.
 */
export async function request<T = unknown>(
  rt: Runtime,
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const key = apiKey(rt.env);
  if (!key) {
    throw new ApiError(
      'NOT_CONFIGURED',
      'PROJECT_SITES_API_KEY is not set. Create an org API key at https://projectsites.dev/admin/api-tokens and export it before starting the server.',
    );
  }

  if ((options.form && options.body !== undefined) ||
      Object.keys(options.headers ?? {}).some(name => name.trim().toLowerCase() === 'authorization')) {
    throw new ApiError('INVALID_INPUT', 'Conflicting body or authentication options.');
  }
  const url = buildUrl(path, options.query, rt.env);
  const method = (options.method ?? 'GET').toUpperCase();
  const headers: Record<string, string> = {
    Authorization: `Bearer ${key}`,
    Accept: 'application/json',
    'User-Agent': 'projectsites-mcp/2.0',
    ...options.headers,
  };

  let payload: BodyInit | undefined;
  if (options.form) {
    // Let fetch set the multipart boundary; an explicit content-type breaks it.
    payload = options.form;
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(options.body);
  }

  const timeout = options.timeoutMs ?? requestTimeoutMs(rt.env);
  if (!Number.isInteger(timeout) || timeout <= 0 || timeout > 2_147_483_647) {
    throw new ApiError('INVALID_INPUT', 'Invalid request timeout.');
  }
  const controller = new AbortController();
  const { signal } = controller;
  const timer = setTimeout(() => controller.abort(), timeout);
  let response: Response | undefined;
  try {
    response = await rt.fetchImpl(url, { method, headers, body: payload, signal, redirect: 'error' });
    if ([204, 205].includes(response.status)) return null as T;
    const text = await readBody(response, signal);
    const mime = response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
    const json = mime === 'application/json' || mime?.endsWith('+json');
    let parsed: unknown = null;
    if (json) {
      try { parsed = JSON.parse(text); }
      catch { throw new ApiError('INVALID_RESPONSE', 'Invalid JSON returned by Project Sites.'); }
    }
    const body = parsed as { ok?: unknown; success?: unknown; error?: { message?: unknown } | string } | null;
    if (!response.ok) {
      const message = typeof body?.error === 'string' ? body.error : body?.error?.message;
      const safe = typeof message === 'string' ? message.replaceAll(key, '[redacted]').slice(0, 512) : 'API request failed';
      throw new ApiError('HTTP_' + response.status, safe, response.status);
    }
    if (body?.ok === false || body?.success === false) throw new ApiError('API_ERROR', 'API reported failure.');
    if (json) return parsed as T;
    return (text.length > MAX_TEXT ? text.slice(0, MAX_TEXT) + '… [truncated]' : text) as T;
  } catch (error) {
    if (signal.aborted) throw new ApiError('TIMEOUT', 'Request exceeded ' + timeout + 'ms.');
    if (response && !response.ok && !(error instanceof ApiError && error.status === response.status)) {
      throw new ApiError('HTTP_' + response.status, 'API request failed', response.status);
    }
    if (error instanceof ApiError) throw error;
    const refused = error instanceof Error && error.message === 'ECONNREFUSED';
    throw new ApiError('NETWORK', refused ? 'ECONNREFUSED' : 'API transport failed.');
  } finally {
    clearTimeout(timer);
  }
}

async function readBody(response: Response, signal: AbortSignal): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) return '';
  const cancel = () => { void reader.cancel().catch(() => {}); };
  signal.addEventListener('abort', cancel, { once: true });
  let bytes = 0;
  const chunks: Uint8Array[] = [];
  try {
    for (;;) {
      signal.throwIfAborted();
      const { done, value } = await reader.read();
      signal.throwIfAborted();
      if (done) break;
      bytes += value.length;
      if (bytes > 1_048_576) throw new ApiError('RESPONSE_TOO_LARGE', 'Response exceeds 1 MiB.');
      if (value.length) chunks.push(value);
    }
    try { return new TextDecoder('utf8', { fatal: true }).decode(Buffer.concat(chunks)); }
    catch { throw new ApiError('INVALID_RESPONSE', 'Invalid UTF-8 response.'); }
  } catch (error) {
    cancel();
    throw error;
  } finally {
    signal.removeEventListener('abort', cancel);
    reader.releaseLock();
  }
}

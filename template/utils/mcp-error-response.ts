/** JSON tool results. Protocol-level errors remain the SDK's responsibility.
 * See reference/mcp-error-semantics.md for integration and failure cases.
 */

/** A single MCP content block. */
export interface McpContentBlock extends Record<string, unknown> {
  type: "text";
  text: string;
}

/** A well-formed MCP tool result. */
export interface McpToolResult extends Record<string, unknown> {
  isError: boolean;
  content: McpContentBlock[];
}

/** Structured error payload written into content[0].text on failure. */
export interface McpErrorPayload {
  code: string;
  status?: number;
  message: string;
}

// ---------------------------------------------------------------------------
// Success helper
// ---------------------------------------------------------------------------

/**
 * Return a successful MCP tool result.
 *
 * Use when the upstream call completed with a 2xx (or a successful local
 * operation). An empty list / null result is still a SUCCESS — the operation
 * worked, it just found nothing.
 *
 * @param data — Any serialisable value to return to Claude.
 */
export function mcpOk(data: unknown): McpToolResult {
  try {
    const text = JSON.stringify(data, null, 2);
    if (typeof text === "string") return { isError: false, content: [{ type: "text", text }] };
  } catch {
    // Circular structures and BigInt cannot cross a JSON boundary.
  }
  return failure({ code: "SERIALIZATION_ERROR", message: "Result could not be encoded as JSON." });
}

function failure(payload: McpErrorPayload): McpToolResult {
  return { isError: true, content: [{ type: "text", text: JSON.stringify(payload) }] };
}

// Accept legacy parameters without forwarding untrusted response bodies or exception text.
export function mcpHttpError(status: number, _body?: unknown): McpToolResult {
  return failure({ code: "HTTP_ERROR", status, message: `HTTP ${status}` });
}

export function mcpCaughtError(_err: unknown, code = "FETCH_ERROR"): McpToolResult {
  return failure({ code, message: "The upstream request could not be completed." });
}

/**
 * Return an error MCP tool result for a Zod / input validation failure.
 *
 * @param message — Human-readable description of what was invalid.
 */
export function mcpValidationError(message: string): McpToolResult {
  const payload: McpErrorPayload = { code: "VALIDATION_ERROR", message };
  return {
    isError: true,
    content: [{ type: "text", text: JSON.stringify(payload) }],
  };
}

/**
 * Return an error MCP tool result for a known size-limit breach.
 *
 * @param what    — What exceeded the limit (e.g. "Input", "Response").
 * @param limit   — The limit that was exceeded (e.g. "64KB", "1MB").
 */
export function mcpSizeLimitError(what: string, limit: string): McpToolResult {
  const payload: McpErrorPayload = {
    code: "SIZE_LIMIT_EXCEEDED",
    message: `${what} exceeds ${limit} limit.`,
  };
  return {
    isError: true,
    content: [{ type: "text", text: JSON.stringify(payload) }],
  };
}

// ---------------------------------------------------------------------------
// JSON endpoint handling
// ---------------------------------------------------------------------------

/** Read a bounded response before decoding. A missing body is valid only for 204/205. */
export async function mcpFetch(
  fetcher: () => Promise<Response>,
  maxBytes = 1_048_576,
): Promise<McpToolResult> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) {
    return mcpValidationError("Expected a positive response byte limit.");
  }
  try {
    const response = await fetcher();
    if (!response.ok) {
      void response.body?.cancel().catch(() => {});
      return mcpHttpError(response.status);
    }
    if (response.status === 204 || response.status === 205) return mcpOk({});
    const reader = response.body?.getReader();
    const chunks: Uint8Array[] = [];
    let bytes = 0;
    try {
      while (reader) {
        const chunk = await reader.read();
        if (chunk.done) break;
        bytes += chunk.value.byteLength;
        if (bytes > maxBytes) {
          void reader.cancel().catch(() => {});
          return mcpSizeLimitError("Response", `${maxBytes} bytes`);
        }
        chunks.push(chunk.value);
      }
    } finally {
      reader?.releaseLock();
    }
    const data = new Uint8Array(bytes);
    let offset = 0;
    for (const chunk of chunks) {
      data.set(chunk, offset);
      offset += chunk.byteLength;
    }
    try {
      return mcpOk(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(data)));
    } catch {
      return failure({ code: "INVALID_JSON", message: "Expected a UTF-8 JSON response." });
    }
  } catch (error) {
    return mcpCaughtError(error);
  }
}

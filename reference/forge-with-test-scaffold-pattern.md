# Forge test scaffolds

Follow [the generator rule](../rules/forge-with-test-scaffold-pattern.md). These are adaptation patterns. Inspect actual generated imports, exports and operation names before writing a test. Verify test discovery and execute the generated project offline.

## OpenAPI client unit tests

Exercise a generated client using a local fixture and synthetic credentials. For this Vitest example supply a project adapter called `sendFixture` that invokes the client with fixed input. Verify transport behavior and cleanup.

```typescript
import { afterEach, expect, it, vi } from 'vitest';
import { sendFixture } from './fixture';

afterEach(() => { vi.unstubAllGlobals(); });

it('parses an accepted result', async () => {
  const request = vi.fn().mockResolvedValue(Response.json({ id: 'msg_123' }));
  vi.stubGlobal('fetch', request);
  expect(await sendFixture()).toMatchObject({ id: 'msg_123' });
  expect(request).toHaveBeenCalledTimes(1);
});

it('rejects an unauthorized request', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 401 })));
  await expect(sendFixture()).rejects.toThrow();
});
```

Also assert the intended method, encoded path and body without snapshotting credentials. Exercise malformed responses, cancellation, bounded retries and the client's documented error classification. Block external traffic independently of the stub.

## Webhook verification

Use the provider's supported test helper, a synthetic secret and the original raw bytes. Generate a fresh valid header for the same payload in the positive control. Keep timestamps deterministic.

| Fixture | Required result |
|---|---|
| Valid signed delivery | Accept once and record the intended state transition. |
| Changed bytes with the original signature | Reject before any write. |
| Correctly signed stale timestamp | Reject outside the configured tolerance. |
| Duplicate valid delivery | Preserve the completed result without repeating effects. |
| Interrupted handler | Resume safely from recorded progress after verification. |

## OAuth callback browser tests

- Start at the application using a local provider fixture and an isolated browser context. Follow the actual redirect and preserve server-issued state and session binding.
- Exchange the fixture authorization code once with the original PKCE verifier. Verify the destination and protected session without capturing tokens.
- In fresh flows check missing, mismatched and reused state, rejected exchanges and expired codes. Verify that no authenticated session or credential remains after failure.
- Keep production credentials and live callbacks out of synthetic tests. Disable recording of sensitive callback URLs.

## GraphQL query and HTTP tests

Generate typed client tests for variables and response mapping plus an HTTP-level test against a controlled endpoint. Exercise successful data, request errors, partial data with errors and denied operations. A successful HTTP status alone does not establish success.

For every generator rerun with identical input and verify no unexpected writes. Reject incompatible schemas and preserve existing user edits on error.

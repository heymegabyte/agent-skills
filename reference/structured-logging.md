# Structured logging

Use the [logging contract](../rules/structured-logging.md) and [production telemetry policy](production-observability-default-on.md). Build bounded events at the source. Test delivery separately for each approved sink.

## Worker-side event construction

This example covers one untraced operation with locally generated request IDs. Use the shared typed logger in production. Reject unknown classifications before serialization.

```ts
interface Outcome {
  requestId: string;
  env: 'production' | 'development';
  result: 'completed' | 'failed';
}

export function event(input: Outcome) {
  if (typeof input.requestId !== 'string' ||
      !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(input.requestId)) return;
  if (input.env !== 'production' && input.env !== 'development') return;
  if (input.result !== 'completed' && input.result !== 'failed') return;
  return {
    level: input.result === 'failed' ? 'error' : 'info',
    ts: Date.now(),
    msg: 'report.generate',
    workerId: 'reports',
    env: input.env,
    requestId: input.requestId,
    result: input.result,
  };
}
```

Drop invalid events without changing the application response. Serialize once at the sink and confirm fields survive ingestion. Forward sanitized errors to Sentry once. Avoid raw exception messages, stacks, arbitrary tags, breadcrumbs and recursive exporter failures.

## Per-request middleware

```ts
import { createMiddleware } from 'hono/factory';

interface RequestContext {
  Variables: { requestId: string };
}

export const requestContext = createMiddleware<RequestContext>(async (c, next) => {
  c.set('requestId', crypto.randomUUID());
  await next();
});
```

Register before routes with `app.use('*', requestContext)` and read `c.get('requestId')` downstream. Use the same variables type on the app. Do not reflect arbitrary incoming identifiers into logs or responses.

Where tracing is active, include the real trace and span IDs from trusted instrumentation. Apply the project's trust policy to inbound trace context. Never turn request IDs into synthetic W3C trace IDs or use them for access control.

## Analytics and privacy verification

- Before PostHog capture confirm purpose, consent, identity policy and retention. Account IDs, payment details and correlation fields each need independent approval.
- Check a known safe event and a rejected input with synthetic sensitive markers. Inspect the serialized output, exporter, destination, exceptions and retry buffers. Unknown fields must stay absent.
- Check sampling and transport failures separately. Missing events alone cannot prove that sensitive data was filtered.

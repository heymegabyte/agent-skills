# Backwards-Compatibility Removal Cadence — implementation reference

Use the [removal rule](../rules/backwards-compatibility-removal-cadence.md) to assess a proposed sunset. These examples assume one service and environment.

## 90-day no-use detection queries

Bind one integer cutoff in UTC epoch seconds, calculated 90 days before the review. This D1 example assumes an INTEGER column storing seconds in `route_analytics.last_called_at` and a normalized, nonempty route identifier. Confirm the schema and units first.

```sql
SELECT route_path, MAX(last_called_at) AS last_use
FROM route_analytics
WHERE route_path IS NOT NULL AND trim(route_path) <> ''
GROUP BY route_path
HAVING COUNT(*) = SUM(CASE WHEN typeof(last_called_at) = 'integer'
                            AND last_called_at >= 0 THEN 1 ELSE 0 END)
   AND MAX(last_called_at) < ?
ORDER BY last_use, route_path;
```

- One recent, missing or malformed observation disqualifies a route. A route with no rows is unknown. Compare against the full route inventory.
- Check retention, sampling, ingestion failures and last successful collection across all relevant regions, clients and methods. Include anonymous calls, scheduled jobs and retries.
- Confirm usage independently for flags and columns. An old update timestamp, a zero rollout or a stopped analytics pipeline cannot prove inactivity.
- Store aggregate counters or minimized observations. Never record raw URLs with secrets. Missing telemetry blocks the removal decision.

## Soft-warn header implementation

Use a fixed, verified replacement link. Supply UTC Unix seconds for deprecation and sunset, in that order. This example supports nonnegative dates through year 9999.

```js
function addDeprecationHeader(response, deprecatedAt, sunsetAt) {
  if (!Number.isSafeInteger(deprecatedAt) || !Number.isSafeInteger(sunsetAt)
      || deprecatedAt < 0 || deprecatedAt >= sunsetAt || sunsetAt > 253402300799) {
    throw new RangeError('Invalid retirement schedule');
  }
  const headers = new Headers(response.headers);
  headers.set('Deprecation', '@' + deprecatedAt);
  headers.set('Sunset', new Date(sunsetAt * 1000).toUTCString());
  headers.append('Link', '</api/v2/donations>; rel="successor-version"');
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
```

- Apply once to a fresh, unconsumed standard HTTP response for the documented route. Hand the returned response to the client. Both objects reference the same body stream.
- Use framework-native header APIs for upgrades or responses carrying special runtime metadata. Check multiple cookies and links after edge transforms.
- Verify [Deprecation](https://www.rfc-editor.org/rfc/rfc9745.html) and [Sunset](https://www.rfc-editor.org/rfc/rfc8594.html) on the served response.

## Hard-warn / Remove: 410 Gone handler

Keep the route functional through the warning stages. After authorized retirement, return 410 for a known permanent removal with migration instructions when disclosure is appropriate.
Keep the transition handler for at least 30 days. Preserve access checks and explicitly control caching to permit recovery.

## Migration ownership

One change owner inventories clients, tests old and new contracts, verifies traffic and preserves recovery. Keep destructive schema changes separate and subject to explicit authorization.

## Changelog entry template

Include route and method, warning and sunset dates with time zone, supported versions, migration steps, owner and support path.
For a donations API changing from an array to a page object, explain how to iterate `data` and follow each cursor. Verify consumers handle empty and final pages.

Run `node --test tests/deprecation-guidance.test.mjs` in this checkout for offline query and response checks.

---
name: "Uptime and Health"
version: "1.3.0"
updated: "2026-12-14"
description: "Separate Worker liveness from dependency readiness, check release identity and freshness, monitor scheduled delivery and publish independent incident status."
---

# Uptime and health

## Define the signal

- Serve `/api/health` and its compatibility alias `/health` from the Worker before the SPA fallback. Aim for under 500 ms on the shallow path. Measure external latency separately.
- Bind [version metadata](https://developers.cloudflare.com/workers/runtime-apis/bindings/version-metadata/) as `RELEASE`. Use its deployed ID and a fresh ISO timestamp. The colo is diagnostic, and isolate lifetime cannot measure service uptime.
- Restrict `/health/deep` to authorized operators. This sample requires D1, KV and R2. Seed a stable KV text value `ready` and an R2 object at key `__health` in their respective stores before rollout.
- An absent sentinel fails readiness. KV can cache misses. D1 checks query execution, KV checks readability and R2 checks metadata. Exercise actual product reads and writes separately with synthetic data.

## Worker response

Save as `health.mjs`. Each probe has a four-second budget within a five-second deep response target. The timer bounds the wait and cannot cancel a binding operation already in progress.

```js
async function probe(read, ms) {
  let timer;
  try {
    const deadline = new Promise(resolve => {
      timer = setTimeout(() => resolve('timeout'), ms);
    });
    const result = Promise.resolve().then(read).then(ok => ok ? 'ok' : 'error');
    return await Promise.race([result, deadline]);
  } catch {
    return 'error';
  } finally {
    clearTimeout(timer);
  }
}

export async function health(request, env, deep = false, ms = 4000) {
  const id = env.RELEASE?.id;
  const version = typeof id === 'string' && id.trim() ? id : 'unknown';
  const region = request.cf?.colo || 'unknown';
  let status = version === 'unknown' ? 'error' : 'ok';
  let checks;
  if (deep) {
    const [d1, kv, r2] = await Promise.all([
      probe(async () => (await env.DB.prepare('SELECT 1 AS ready').first())?.ready === 1, ms),
      probe(async () => await env.KV.get('__health') === 'ready', ms),
      probe(async () => (await env.R2.head('__health'))?.key === '__health', ms),
    ]);
    checks = { d1, kv, r2 };
    if (status === 'ok' && Object.values(checks).some(x => x !== 'ok')) status = 'degraded';
  }
  return Response.json({ status, version, region, timestamp: new Date().toISOString(), checks }, {
    status: status === 'ok' ? 200 : 503,
    headers: { 'Cache-Control': 'no-store' },
  });
}
```

In Hono, register the same handler `c => health(c.req.raw, c.env)` on both shallow routes. Use `c => health(c.req.raw, c.env, true)` behind operator middleware. Exclude all three from edge cache rules.

## Monitor from outside the application

- Configure Better Stack or UptimeRobot for the canonical HTTPS URL. Verify the interval, timeout, alert recipients and escalation capabilities on the selected plan.
- Require HTTP 200 and the expected response contract. A login redirect or a cached HTML fallback can otherwise look healthy. Pair this probe with a homepage-start journey that verifies the saved result.
- Cloudflare Load Balancing monitors evaluate configured endpoints. Coolify health checks evaluate a service. Keep an independent external check even when both pass.

## Record scheduled observations

Use a separate Worker with a five-minute UTC cron, a Queues producer named `REPORTS`, a fixed public `TARGET` URL and the expected application release ID in `EXPECTED`. The sample assumes one active release and clocks within five seconds. During gradual rollout, check against the authorized release set.

```js
export async function observe(target, expected, send = fetch) {
  try {
    const res = await send(target, {
      redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(5000),
    });
    const type = res.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
    if (res.status !== 200 || type !== 'application/json') {
      await res.body?.cancel();
      return false;
    }
    const data = await res.json();
    const time = Date.parse(data.timestamp);
    const age = Date.now() - time;
    return data.status === 'ok' && typeof expected === 'string' && expected.trim() !== '' &&
      expected !== 'unknown' && data.version === expected &&
      typeof data.region === 'string' && data.region.trim() !== '' &&
      Number.isFinite(time) && new Date(time).toISOString() === data.timestamp &&
      age >= -5000 && age <= 30000;
  } catch {
    return false;
  }
}

export async function scheduled(event, env, send = fetch) {
  const ok = await observe(env.TARGET, env.EXPECTED, send);
  await env.REPORTS.send({ target: env.TARGET, scheduledTime: event.scheduledTime, ok });
}

export default {
  scheduled(event, env) { return scheduled(event, env); },
};
```

The default export deliberately omits the runtime context argument from the injected fetch position. A network failure yields a failed observation. A rejected queue write fails the handler. Monitor missing scheduled observations independently.

## Escalation and public status

- Persist one result per target and scheduled time. Deduplicate queue retries and order by scheduled time before counting consecutive failures. Mark gaps unknown. Track late arrivals and delivery failures separately.
- Choose thresholds against the service objective. For example, open one incident after three consecutive failures and resolve it after two consecutive successes. Test late samples, notification retries and recovery.
- Use the configured incident service or Amazon SES for transactional notifications. Verify actual delivery and recovery with a test recipient. Keep private diagnostic details out of alerts and public responses.
- Publish a separate status page with affected capabilities, observed time, incident updates and the next update time. Link from `/status`. Mark stale evidence unknown even if the last sample was green.
- Report successful scheduled checks divided by completed checks for a stated window alongside completed versus expected counts. Show an empty denominator as unknown. Report real request availability separately.

## Verify the monitor

1. Use local fixtures to inject nulls, throws, delays, redirects, malformed bodies and wrong release IDs. Verify both HTTP status and JSON, including every required check. Leave production dependencies running.
2. Compare the deployed release ID with a recent response. Confirm the expected region, when known, and inspect error rates and latency. Confirm independent monitoring can detect a missed run.
3. Discover available read-only MCP tools for Cloudflare metrics, Coolify service state and logs. Record observation time and release. Keep service changes separate from diagnosis.
4. Use Playwright to assert visible incident text, freshness and recovery. Capture a redacted screenshot as supporting evidence and compare the displayed result with the persisted observations.

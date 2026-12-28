---
last_reviewed: 2026-11-29
superseded_by: null
name: "uptimeflare-per-domain-monitoring"
priority: 2
pack: "infra"
triggers:
  - "uptime"
  - "uptimeflare"
  - "status page"
  - "uptime monitor"
  - "new domain"
  - "launch domain"
  - "go live"
  - "monitor the site"
  - "is it up"
---

# UptimeFlare — Per-Domain Uptime on `status.*` (Estate Status Monitoring)

Give every estate product a public UptimeFlare view at `status.<domain>`. Maintain the shared deployment in the `uptime.megabyte.space` repository.

## Division of labor

- `status.megabyte.space` is the public hub. `uptime.megabyte.space` hosts the internal Uptime Kuma dashboard.
- Register internal checks through `uptime-kuma-register`. Keep private topology, hostnames, payloads and account details off the public hub.
- Use `healthchecks-monitor` at `health.megabyte.space` for job heartbeats. Check successful completion separately from startup.

## Architecture

- Reuse the checker Worker, D1 database, 1-min cron and Pages project. Verify actual cadence and latest completed sample after deployment.
- In `uptime.config.ts`, use the existing site and monitor helpers. Verify derived monitor IDs, page groups and `siteGroups` against `util/siteFilter.ts`.
- Check hub, individual product, preview and unknown hosts. The current fallback can expose the full directory. Publish only approved public data.
- Verify host isolation in HTML, API responses and cached views. Block launch if an unknown host exposes restricted content.

## Monitor design

- Cover the homepage, a working public health endpoint where available and each relevant live customer surface. Verify expected content and final origin.
- A redirect, Access challenge or 403 can show edge reachability while application health remains unknown. Keep separate probes for those signals.
- Stage sites awaiting initial DNS activation outside the active list. Keep established monitors visible during outages, including DNS failures.
- Label missing and stale data explicitly. Check probe failures, checker errors, D1 writes and notification delivery independently.
- Model total probes, retries, subrequests and CPU against [current limits](https://developers.cloudflare.com/workers/platform/limits/).

## Domain launch

1. Confirm the zone, owner, expected host, existing routes and deployment authority. Preserve the displaced service and prepare rollback.
2. Preview with `DRY_RUN=1 node scripts/provision-uptime-domains.mjs` in the status repository. Check `SKIP_STATUS_DOMAINS` and the actual Pages target.
3. Review all proposed zone changes. Attach the Pages custom domain before directing traffic. Inspect the script order before applying any changes.
4. Scope approved writes to the intended hosts. Coordinate external DNS with the zone owner. Verify TLS, the served group and a fresh probe.

## Deploy with Terraform and Wrangler

- Run Terraform validation and review a saved plan against the intended account, backend and revision. Keep plan files private.
- Apply only the authorized plan. Run `wrangler pages deploy` for the verified output, project and production branch under the release owner's control.
- Verify deployed revision, Worker binding, checker heartbeat and customer view. Exercise a controlled failure and recovery in an isolated fixture.

## Visual standard

- Retain the black and cyan estate design, status ring, response charts, gradient wordmark and branded header and footer. Use estate navigation and required notices.
- Show state, time window, incident details and last sample in text. Respect reduced motion and test keyboard use, contrast and narrow layouts.
- Verify the hub and a product through approved browser captures. Review loading, empty, stale, degraded and recovered states.
- Serve 1200×630 branded `/og.png` and `/featured-image.png` assets. Validate absolute sharing URLs on each approved hostname.

## Reference incidents

- On 2026-11-29 the team consolidated per-product views. The 2026-11-30 rename moved public pages to `status.*` and internal Kuma to `uptime.megabyte.space`.
- Confirm the replacement host works before cutover. A denied write requires approved access. Browser sign-in alone grants no new authority.
- See [[domain-named-project-dns]], [[cloudflare-native-provisioning]], [[verification-loop]] and [[scale-honesty-100x]].

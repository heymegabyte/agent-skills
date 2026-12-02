# Reconcile ProjectSites wildcard route publication

ProjectSites' standard production Wrangler deploy repeatedly uploads the
Worker and updates the container, then exits 1 at the account Worker
routes API with error 10022. At caller commit `a356d7652`, Cloudflare
reported new Worker version `2f131ff3-c725-4d5d-86a3-e12aa5d2ed93` at
100% traffic. The zone Workers Routes dashboard independently listed
`*/*` and `*.projectsites.dev/*` assigned to `project-sites`, alongside its
specific host rules. All required apex URLs passed after the cache purge.
This is a partial publication result, with the existing wildcard route
visible and the requested reconciliation rejected.

Cloudflare documents the catch-all as a way to reach the Worker for custom
hostnames that enter a SaaS zone. Removing it could affect customer vanity
domains. The ProjectSites production owner should verify active SaaS-zone
status, fallback origin, route ownership and precedence, then reconcile
the supported deployment plane with the live route inventory. High priority
because deployments currently report errors after partial state changes.
Do not change existing routes as part of the unrelated RTK caller rollout.

Acceptance requires a repeatable production deploy with a successful
route step, independent Worker and container readback, and verified apex,
platform subdomain, and approved customer custom-hostname reachability.
Retain exact route inventory and a restoration path before mutation.

[Cloudflare SaaS Worker routing](https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/start/advanced-settings/worker-as-origin/)

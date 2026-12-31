---
name: services-portal-architecture-sync
priority: 3
pack: infra
triggers: [services.megabyte.space, services portal, estate directory, service listing, domain retirement]
summary: Keep the services portal catalog and icons current when domains or access change.
---

# Keep the services portal current

Update `home.megabyte.space` (serves `services.megabyte.space`) in the same turn as any estate launch, rename, retirement, access change or admin console change. Include every brand and `*.megabyte.space` host, app and service.

- Edit `foundationalCatalog` in `src/catalog.ts`. Leave `src/discovered.json` to the Cloudflare Pages and GitHub discovery job.
- Give every host one punctuated 10–14-word sentence in `src/catalog-descriptions.json`.
- Keep `excludedHosts` and `excludedHostPrefixes` in `src/catalog-policy.json` consistent with `retired` and exclusion tests in `src/catalog.test.ts`. Reverse exclusions on reactivation.
- List SSO hosts under `ssoProtectedHosts` in `src/access-policy.json`. Add only verified login or admin links to `catalogOverrides` in `worker/index.ts`.
- Map every host in `src/branded-icons.json`. Known services always need an icon in place of the `Globe2` fallback.
- Prefer the site's apple-touch-icon.png or favicon.svg saved as `public/icons/<host>.{png,svg}`. For unreachable or SSO hosts, use a custom SVG with #060610, #00E5FF and #7C3AED. SimpleIcons slugs work for third parties.
- Verify every `/icons/*` path resolves and inspect a browser screenshot to confirm the icons render.
- Bump `catalogCacheKey` in `worker/index.ts` to rebuild the 24-hour KV cache on deploy.
- Run `pnpm test` and `pnpm build`, deploy within release authority, then verify the change on the live portal, in `/api/catalog` and via the new `catalogVersion` in `/api/health`.

See [[domain-named-project-dns]], [[drift-detection]], [[interconnectedness]], [[verification-loop]], [[uptimeflare-per-domain-monitoring]] and [[prompt-as-training-signal]].

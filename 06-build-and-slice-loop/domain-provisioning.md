---
name: "Domain Provisioning"
version: "3.0.0"
updated: "2026-12-21"
description: "Prepare and verify an owned domain, accessible launch experience, Worker origin and release rollback."
---

# Domain Provisioning

## Confirm the destination

A domain-shaped folder identifies the intended public URL. Check the repository, approved project record, account and active zone before provisioning. Follow `rules/domain-named-project-dns.md` for delegation and cutover. Preserve the current service while validation is pending.

## Build the first useful experience

- Start with the ProjectSites.dev template, React 19, Vite, Hono and `@theme.tools/ui`. Ship the requested application. For an approved prelaunch page, explain the offer, give one real next action and identify the operator.
- Use Sora, Space Grotesk and JetBrains Mono with the project palette `#060610`, `#00E5FF`, `#50AAE3` and `#7C3AED`. Check contrast, visible focus, touch targets and keyboard operation.
- Keep decorative motion optional. Respect reduced motion and provide a pause control for qualifying automatic motion [lasting over five seconds](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html).
- Provide truthful titles, descriptions, canonical URLs, social imagery, icons, manifest and accurate structured data. Publish language alternatives only for translated pages. Include the privacy notice and real contact route.
- For an authorized waitlist, collect explicit consent. Validate Turnstile server-side, constrain list membership and use Listmonk opt-in. Send transactional mail through a verified SES identity.
- Test invalid input, duplicate signup, expired challenge, provider outage and recovery. Announce form results accessibly and avoid revealing prior membership.

## Prepare the release

This `wrangler.toml` assumes the build emits deployable assets in `public`. Substitute the actual output directory, approved hostname and tested date. Keep domain settings explicit in the deployed environment.

```toml
name = "example-com"
main = "src/index.ts"
compatibility_date = "2026-06-01"
workers_dev = false
preview_urls = false
routes = [{ pattern = "example.com", custom_domain = true }]

[assets]
directory = "./public"
binding = "ASSETS"
```

- Configure an authorized `www` hostname separately and redirect to the canonical origin, preserving path and query. Test for loops. Keep unrelated records intact.
- Reserve API paths for Hono. Test that SPA fallback cannot answer API errors or expose private assets. Configure Worker-first handling for paths that require authorization.
- [Static asset headers](https://developers.cloudflare.com/workers/static-assets/headers/) apply to asset responses. Set headers on Worker responses in code. Generate a fresh nonce per dynamic document and match the CSP to its scripts. Avoid shared caching of nonce-bearing HTML.
- Build and run the repository checks. Inspect `pnpm exec wrangler deploy --dry-run` for the intended entry point and bindings. Record the prior version, DNS state and rollback procedure.

## Publish under one release owner

- Acquire the project release lock. Recheck the target and revision, run the authorized release command once and record its deployment ID. Follow certificate and domain status to readiness.
- Purge changed public URLs using the correct zone’s [purge API](https://developers.cloudflare.com/cache/how-to/purge-cache/purge-by-single-file/). Include custom cache-key variants when applicable. Check both HTTP status and API success.

```json
{"files":["https://example.com/","https://example.com/og.png"]}
```

## Verify the public result

- Resolve the canonical host externally. Verify TLS, redirect chain, expected status and MIME type for `/`, `/api/health`, `/og.png`, `/favicon.svg`, `/apple-touch-icon.png` and the manifest.
- Match an uncached release marker to the deployed revision. Decode images and parse health JSON. Check an unknown API path returns a real error. Confirm protected paths deny anonymous requests.
- Start at the homepage and complete the primary journey at all six project breakpoints. Use an isolated test tenant. Check focus, reduced motion, offline recovery, accessibility, Web Vitals and browser errors.
- On failure, halt rollout, restore compatible code and routing, purge affected URLs and rerun the same probes. Worker rollback does not revert migrations or external state.
- After successful verification, update canonical monitors and links. Where authorized, use `gh repo edit OWNER/REPO --homepage https://example.com` with verified values. Keep topics, description and README accurate.

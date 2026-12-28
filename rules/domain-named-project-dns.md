---
last_reviewed: 2026-12-21
superseded_by: null
name: "domain-named-project-dns"
priority: 2
pack: "core"
triggers:
  - "dns"
  - "domain"
  - "custom domain"
  - "deploy"
  - "go live"
  - "website up"
  - "workers.dev"
---

# Domain-named project DNS

Verify the project domain from public DNS through TLS to the deployed application before reporting a successful release.

The project domain is the production destination. Include DNS and TLS in the first authorized release. A provider preview cannot establish success at the canonical URL. A folder name alone grants no authority to purchase a domain, move its delegation or replace a live service.

## Discover the zone

1. [MUST] Compare the domain with repository configuration, existing releases and the project record. Use scoped credentials under `[[cloudflare-native-provisioning]]`.
2. Query authorized zones by account and exact name, handling pagination. Check delegated child zones and select the most specific authoritative zone. Stop on ownership ambiguity.
3. Confirm zone status and compare authoritative nameservers with parent delegation. Registration, DNS hosting and Worker routing are distinct operations.
4. If a zone is missing, confirm onboarding authority. Inventory records before an authorized [full setup](https://developers.cloudflare.com/dns/zone-setups/full-setup/setup/). Preserve MX, TXT, CAA, verification records and child delegations.
5. Coordinate registrar nameservers and [DNSSEC](https://developers.cloudflare.com/dns/dnssec/) with the current operator. Avoid a stale parent DS during migration. Verify delegation and the resulting chain of trust before claiming readiness.

## Cut over safely

- Record existing DNS values, TTLs, proxy settings, routes and deployment version. Keep the old origin available while propagation and certificate validation are pending.
- For a Worker origin use the exact Custom Domain. A conflicting CNAME requires a coordinated migration. For a Worker in front of an existing origin use a proxied DNS record and a matching Route.
- Keep development and preview exposure disabled. Verify any authorized aliases and redirect behavior. Use the SaaS workflow for customer-controlled hostnames.

## Verify from outside the workstation

```bash
dig +short NS example.com
dig +short A example.com
dig +short AAAA example.com
curl --silent --show-error --fail --output /dev/null --write-out '%{http_code}\n' https://example.com/
```

- Substitute the actual zone and host. Compare independent recursive and authoritative answers with expected routing. An empty AAAA answer alone does not establish an outage.
- Inspect TLS and the exact HTTP status. The command reports redirects separately. Verify final content, release marker, health and assets on the real domain as described in `06-build-and-slice-loop/domain-provisioning.md`.
- A forced address with `curl --resolve` can isolate cached DNS failures. Verify normal public resolution again before declaring success. Report pending validation with its evidence and preserve rollback access.
- Update monitors, canonical links and callbacks after verification. On regression restore the prior routing and verify again.

## Incident lesson

The deskl.ink incident showed why a working temporary URL can conceal missing production DNS. Follow `[[website-build-doctrine]]`, `[[verification-loop]]` and `[[logo-generation]]` for the remaining release checks.

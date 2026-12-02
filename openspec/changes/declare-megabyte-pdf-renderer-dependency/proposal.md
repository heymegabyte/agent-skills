# Declare the Megabyte PDF renderer deployment dependency

The final RTK release candidate passed all 18 Wrangler dry-runs.
The site commit `4fb71ea` and fork commit `836d4b4` were pushed to
their authoritative branches. Live `pnpm deploy` then published five
Workers before Cloudflare rejected the Google gatekeeper with API code
10143 because its `PDF_RENDERER` service target `pdf-renderer` did not
exist. The fork contains a renderer package and its upstream release
manifest includes it. The Megabyte outer deployment omits it and a
Wrangler dry run does not validate service existence.

The Megabyte deployment owner should publish the existing renderer as
a private Worker named for this installation, before the Google
gatekeeper, and resolve the Google binding to that name. Preserve the
existing renderer entry point, CPU setting, and no-public-route
boundary. Priority is high because the public router release and
scheduled RTK verification depend on finishing the ordered deploy.

Acceptance requires a test of the derived binding and deploy order,
a successful renderer dry run, and authenticated live readback of the
renderer and Google gatekeeper. Complete the release, purge the five
edge URLs, verify the assets and active router version, and capture the
scheduled RTK evidence separately.

Read-only Wrangler status verified exactly five live deployment changes
and confirmed that the active router and backend remain at versions
`9120ecba-f9c8-407e-9a5e-bfd1d27903cd` and
`f37d5fe4-302d-42c6-a050-9d530e89efd2`. Public `/health` returned the
same router version. The private artifact
`production-verified-partial-release-xpczl4xg.json` records authoritative
active deployments for all 18 Workers and the preceding deployment for
each changed Worker. It supersedes the earlier list-based snapshot,
which incorrectly assumed the first list entry was the newest.

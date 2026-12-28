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

## Production completion and hosted canary

Megabyte `4de5b79` generates a private `megabyte-os-pdf-renderer`
before the Google gatekeeper and rewrites the latter's service target
while retaining its named entrypoint. All 29 deploy-script tests,
script typechecks, and both targeted Wrangler dry runs passed.

The standard live deployment completed all 19 Worker uploads and
committed outer deploy receipt `99f5a29`, retaining fork `836d4b45`.
The final script's redundant fork push failed because the submodule is
detached. Remote readback confirmed that the exact fork pin was already
published to `megabyte-os`. Wrangler status showed 100 percent traffic
on router `cfe91740-9025-4fe7-82ea-5c20277009aa`, backend
`bcd936b0-0c2a-4f9a-9e3f-04bf3a2edb26`, renderer
`788df31b-3aa8-449e-a1a2-c846f34bbbeb`, and Google gatekeeper
`58af8e25-ffc1-44fd-93d4-dbe6cd38fa42`.

The Cloudflare dashboard confirmed the five-URL purge. Edge checks
returned HTTP 200 for all required URLs, with the site root HTML,
versioned health JSON, and three built image bytes matching exactly.
Anonymous HTML navigation also took the existing sign-in redirect.
The probe explicitly bypassed the workstation curl configuration and
sent the expected image media headers.

The hosted manual workflow [46886785637](https://github.com/heymegabyte/megabyte.space/actions/runs/46886785637)
finished successfully on Claude DeepSeek, pinned to `67ce5196`.
It preserved the site commit and recorded one filtered result for one
confirmed eligible command in 23 completed Bash payloads. The
23 observed payloads totaled 75,971 raw and 48,724 presented bytes.
The hosted report matched the private runner by SHA-256. One US Cloud
observation `cf01e23ed5fddb30` matched the available counters.
Provider usage was unavailable in that receipt. The latest scheduled
workflow remains on the previous site commit.

The pinned recovery CLI independently read the manual canary's retained
ripgrep output on Ubuntu. All 28,576 bytes and 240 lines matched the
persisted callback. SHA-256 was
`360087f3e4bad13479e213d8debf34c3d3f1042ab02c8d30abd1d86842fe34b9`.
A literal marker query returned one exact 112-byte line. The original
filtered receipt presented 1,329 bytes in 31 ms. No search was rerun.

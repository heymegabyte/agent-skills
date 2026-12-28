# Design

## Context

On 28 December 2026, the Legion user controller and its dedicated tunnel were active.
Its loopback health request returned HTTP 200. Omen passed its native release,
ZFS, desktop image, private endpoint and eight-container registration checks.
Three GitHub listeners remained on Legion. The owner account lacked organization runner inventory access.

The Proxmox QEMU inventory at 11:38:01 UTC showed Coolify VM 100 running
with 65,536 MiB. VMs 101 and 102 were absent. The matching private operator
receipt is `host-roles-verified.json` with SHA-256
`aec1b04920cb9b550b3b8b3168407d33e908c21d26f8990cdfba41e16fa61526`.
These observations describe that instant. Recheck inventory before host changes.

## Goals and non-goals

- Operators can identify one live controller and one physical desktop host.
- Retain recovery references, existing client identities and both Coolify target records.
- Keep machine provisioning in install.doctor and product deployment in the owning repos.
- Exclude service, model endpoint, billing, permission, runner and scheduler mutations.

## Decisions

Put current authority before historical examples. Preserve prior machine identifiers
for old evidence and recovery links. Treat the old roster, runner commands and
bootstrap instructions as historical. Rebuilding them could start another writer.
Keep published adapter names for compatibility while requiring live route qualification.

Assess Legion first under the [fleet placement policy](../../../rules/parallel-multi-swarm-orchestration.md).
Compare expected time through verification. Prefer owned compute for comparable estimates.
Use only separately qualified, funded overflow for material gains on independent work.

Require current operating evidence before a handoff. A scheduler event, an idle listener
and a successful health check each measure different conditions. A real worker needs
an eligible issue, a funded route when applicable and a confirmed live lease.

## Risks and trade-offs

- The guides can diverge from the machines again. Test all entrypoints together
  and repeat the runtime checks during cutover or recovery.
- Live checks cover current observations only. Preserve outstanding authentication,
  component support, runner removal and end-to-end verification gates.
- A stale checkout may keep old guidance. Compare the pinned revision before deployment
  and skip any local file with an unrecognized edit.

## Verification and recovery

Use the offline guidance tests, strict OpenSpec validation and the full catalog suite.
Check the release against pinned main and require independent review.
Roll back by reverting this documentation change through the normal publisher.
Keep production ownership and anti-replay checks in effect during documentation rollback.

See [Paperclip deployment](https://docs.paperclip.ing/reference/deploy/deployment-modes/),
[CLI authority](https://docs.paperclip.ing/reference/cli/authentication/),
[Kasm GPU support](https://docs.kasm.com/docs/latest/tutorials/install/gpu)
and [runner removal](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/remove-runners).

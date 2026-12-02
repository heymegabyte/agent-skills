# Project the canonical RTK policy into Paperclip instruction heads

## Problem

Ubuntu's live Paperclip database has 31 idle agents, with 29 managed
`AGENTS.md` heads. None of those heads contains the canonical RTK guidance.
The 53 paused agents have no managed `AGENTS.md` heads. The host has 87
instruction entry files without the guidance, so filesystem inventory alone
cannot identify the active instruction set. Separately, 29 of 34 OpenClaw
workspace instruction files contain the previous policy revision 1.4.0.
These counts came from a read-only database join and an on-host file probe.

## Scope and ownership

The Codex integrator owns the bounded, high-priority rollout. Use the
existing canonical managed-block renderer and the Paperclip revision model to
update the 29 current heads and their matching managed entry files. Refresh
the corresponding approved gateway workspace files where they resolve to
the existing managed root. Keep paused agents, provider routes, permissions,
and schedules in their current state. The fleet-wide sync currently also
modifies status and adapter configuration, so this change needs a scoped
operation that updates instruction state only.

## Acceptance

- Resolve current managed heads to their exact agent and entry file. Verify
  current revision hashes, file identity, and ownership before preparing a
  dry-run diff. Reuse existing rendering and revision conventions.
- Preflight active heartbeats and competing writers. Preserve original
  bytes and revision IDs, and verify recovery from a failed or interrupted
  rollout in a disposable fixture. Detect stale heads before publication.
- Verify all selected heads and their matching files carry one exact
  canonical block, preserve surrounding bytes, and are idempotent on repeat.
  Confirm agent state, routes, and permissions by readback.
- Verify a scoped native eligible command on an approved active route and
  join its contract evidence to the effective instruction revision.

## Live preflight

A follow-up read-only query verified the SHA-256 and byte length of all
29 current revision payloads and matched all 29 adapter paths to their
managed entry locations. All 29 entries are regular files. Twenty-eight
files match their heads byte for byte. The Architect file differs from its
head (31,579 on-disk bytes and 30,792 revision bytes). Preserve both copies
and reconcile that agent separately before choosing a new base. The
routine rollout can prepare the other 28 from matching pairs. A heartbeat
was running during this read, so no live files or heads were modified.

## OpenClaw workspace projection

The 29 regular files under the configured OpenClaw managed root contained
a single policy 1.4.0 block matching repository revision `1800d738` byte
for byte. Under the gateway activation lock, all 29 were atomically
updated to the published 1.5.0 block with their surrounding bytes and modes
preserved. The private rollback directory
`~/.openclaw/rtk-policy-v150-2yoymqxh` retains originals and pre/post hashes.
A repeat run verified all 29 and made zero edits. The gateway configuration
remained byte-identical, and the service stayed active at PID `2549794`.
Six configured workspaces outside the managed root and the Paperclip
database heads were outside this update. Effective loading by fresh turns
remains to be verified.

The configured default shared workspace and Brick Labor's local, untracked
instruction file also received the published 1.5.0 block. Under the same
gateway lock, both edits preserved the existing bytes and file modes. Each
passed an idempotent second invocation. Rollback copies and before/after
hashes are in `~/.openclaw/rtk-policy-default-m4wdwyc9` and
`~/.openclaw/rtk-policy-bricklabor-uf92a_e6`. The gateway remained active at
PID `2549794`. The four remaining project instruction files are tracked by
their respective repositories and require updates through their owning
source and deployment workflows. Neither local edit changed Paperclip
instruction heads or established fresh-turn loading.

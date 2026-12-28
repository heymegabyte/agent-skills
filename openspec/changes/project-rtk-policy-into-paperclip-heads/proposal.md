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

## Paperclip API rollout

The installed Paperclip 2026.1005.0 server uses the agent directory as the
current instruction source. Its SQL instruction heads and revisions are
legacy migration inputs. The API returns a revision token derived from
current file bytes. This supersedes the proposed direct head update.

The authenticated instruction API rejected stale hashes with HTTP 409
for A11y-Auditor and Architect. It accepted an append of the published
policy 1.5.0 block with the current content hash. A batch used the same
conditional write for 27 additional idle agents with no queued or running
heartbeat. The Architect update preserved its current API-authoritative
bytes and left the divergent historical revision intact. Each successful
write verified exact API and on-disk bytes, status, and adapter configuration.

A separate API readback verified exactly one canonical block and matching
hashes on all 29 entries. Private originals and hashes are in
`~/.paperclip/backups/rtk-policy-canary-7li05i_h`,
`~/.paperclip/backups/rtk-policy-batch-8aikjr2u`, and
`~/.paperclip/backups/rtk-policy-architect-5cjlq0gw`. Two other idle
OpenCode agents have no legacy heads, one managed and one external.
Their effective instructions and the fresh-turn canary remain open.

The remaining idle managed OpenCode qualification agent passed the same
guarded write and independent file readback, bringing the managed total
to 30. Its original is in
`~/.paperclip/backups/rtk-policy-opencode-pgmakzn0`. The separate external
MEG-1415 OpenCode agent has two open assignments and retains its
task-specific external instructions.

Fresh OpenClaw A11y run `b6256bc7-a6b0-4e8d-8663-65781add0385` used the
configured Claude DeepSeek fallback. Its retained system prompt carried
policy 1.5.0 and the reply returned the exact fixture marker and policy
sentence. Before this run, the Ubuntu Claude project directory mode was
tightened from 0775 to 0755 because the persisted-output guard rejects
group-writable artifact ancestors. The mode receipt is in
`~/.local/state/rtk-claude-project-mode-avazav9l`. The gateway stayed active.

The fresh run recorded one eligible persisted Bash payload in
`rtk-manual-JIS7ih`. RTK presented 1,819 of 41,959 bytes in 27 ms. All
41,959 bytes matched independently captured ripgrep output, SHA-256
`04ee951609036d8eff75bbcac03d5cb1f741704454ffb2a2d4691e512a019eb3`.
The gateway delivery receipt reported HTTP 200 for Langfuse trace
`e745c80f93e027dd40ed529e9e65b356`. This is an OpenClaw gateway turn.
A fresh Paperclip heartbeat remains a separate acceptance check.

## Fresh Paperclip heartbeat

A task-free A11y-Auditor accepted a single forced-fresh manual wake using
a disposable read-only fixture. Heartbeat
`576d5b0f-2eeb-49b9-b62f-c8cd0d82c6fa` succeeded with exit zero through
the existing direct gateway adapter. Its terminal run ID matched the
gateway receipt `rtk-manual-N9njfM` on Claude DeepSeek. The retained
system prompt included both complete Paperclip and OpenClaw instruction
entries, with their policy 1.5.0 blocks matching byte for byte. The reply
returned the exact fixture marker and the loaded RTK policy sentence.

The receipt recorded one eligible persisted Bash result and 1,851
presented bytes from 45,975 raw bytes in 27 ms. Recovery matched the
reconstructed fixture output byte for byte, SHA-256
`534f5c33ca3a594f7eecb436110e2bd89e9b75ccfd877d49f47d599ef48748f1`.
Langfuse US Cloud observation `ea30e29b9da91c4e` matched all six receipt
counters. The fixture was removed after the terminal heartbeat. The
successful run verifies the existing A11y Paperclip gateway path.

## OpenCode portfolio instruction drift

Both active portfolio slots pointed to managed `AGENTS.md` files. Their
entries lacked the shared fleet instruction to run independently
evaluated eligible checks as standalone commands. Slot 01 already had
the canonical hydration block. Slot 02 also lacked that block. The
absence of legacy SQL heads is expected for these API-managed entries.

While slot 02 was idle with no queued or running heartbeat, the
authenticated instruction API accepted a conditional update using its
current content hash. The update appended the canonical 1.5.0 block
and the existing standalone-check sentence from `control-plane/fleet.py`.
An independent API read and direct file comparison matched the updated
bytes. The adapter configuration was identical before and after.
The private original and both hashes are in
`~/.paperclip/backups/rtk-policy-portfolio-slot02-v5gilwf1`.
Slot 01 was running at the write preflight and did not receive an edit.
A fresh eligible Bash result remains open for both slots.

Slot 01 subsequently became idle with no live or queued heartbeat.
Its conditional API update appended the standalone-check sentence
and preserved its existing canonical block exactly once. Independent
API and filesystem readback matched, and the adapter configuration
was identical before and after. The prior bytes and hashes are in
`~/.paperclip/backups/rtk-policy-portfolio-slot01-3pfknflw`.

The first slot 01 heartbeat after the update,
`17ebf8a3-0aa1-4188-8869-b51ca68d0fbb`, linked to one native OpenCode
session through its retained events. A read-only SQLite join found
one persisted user-prompt part containing both the byte-identical
canonical 1.5.0 block and the standalone-check sentence. This verifies
instruction delivery through the actual Paperclip adapter. The worker
was still active during this read and had no eligible Bash result.

That heartbeat subsequently succeeded. Its 225,404-byte log matched the
terminal database digest
`6227d68abada79d77b84629f480cebe4021394193850defdc874b71b2a24ca5c`.
All eight Bash events carried receipts. Four were exact, two unqualified
and two raw. None exercised the eligible filtering path.

The first post-update session established instruction delivery but did
not exercise the supported corpus. Both portfolio slots then received
one example from the canonical output-compression table, scoped to
existing human-readable searches that already need filenames and line
numbers. The example uses standalone `rg -nH -- pattern path` with
literal arguments. Both conditional writes passed idle preflight.
The API and on-disk readbacks matched, and adapter configurations
were identical before and after. Originals and hashes are retained in
`~/.paperclip/backups/rtk-recipe-portfolio-slot01-br125ckt` and
`~/.paperclip/backups/rtk-recipe-portfolio-slot02-7i4o62qv`.

## Eligible OpenCode result in a registered worker

Portfolio slot 01 had no open assignments or live heartbeats and passed
the existing company budget preflight. One authenticated fresh wake
used its registered LiteLLM DeepSeek V4 Pro route and a disposable
read-only search fixture. Heartbeat
`352f8ed8-5daf-49f0-8ec7-93efcd0290b9` succeeded. The 55,365-byte retained
log matched the terminal database digest
`3f3de662bf9464acd1c7e6af42520d21d82231447a988c6713b21e218a13041d`.

Both Bash events carried receipts. The one eligible search presented
2,092 of 43,892 bytes in 88 ms. The retained artifact matched independent
ripgrep stdout at SHA-256
`f37e522a45570b2bc9b5e3a51a8ff8bfe03c625eed586257dd9278b12fe64cee`.
The other shell event was classified exact. The doctor read four provider
steps with usage, reporting 65,806 input and 346 output tokens, with
28,416 cache-read tokens and 643 reasoning tokens reported separately.
These are provider-reported counters for this run. This does not measure
token savings or establish telemetry delivery to Langfuse Cloud.
The disposable fixture was removed. Permission settings and budget limits
were preserved.

## Remaining managed V4 Pro instruction entry

The 30-profile audit found nine files missing the canonical digest.
Eight were outside the Paperclip-managed instruction root. The remaining
file was the managed entry for the paused OpenCode Context Canary
`98356b54-1e6b-4c41-ac29-53f6f9ba78cc`. Its conditional API write appended
the published block and preserved the original bytes as a prefix.
Independent API and disk readbacks matched. The adapter configuration
was identical and the canary remained paused. Its pre-update file and
both hashes are in `~/.paperclip/backups/rtk-policy-paused-canary-ny4moq61`.
The external files remain the responsibility of their owning source.

An ownership check resolved all eight external paths under Paperclip's
`fleet-recovery` directory. Seven belong to paused workspaces created
for qualification, review or recovery. The eighth is the task-specific
MEG-1415 implementer file, whose idle worker has open assignments.
None of the eight was tracked in a Git checkout. Their missing markers
are recorded separately from managed entry drift. Existing fixture
inputs and the active implementation brief were preserved.

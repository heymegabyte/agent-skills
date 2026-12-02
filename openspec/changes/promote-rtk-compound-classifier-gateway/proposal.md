# Promote the corrected compound-command classifier to the Ubuntu gateway

The ProjectSites and GitLink caller pins include the corrected command
classifier, and GitHub accepts both callers. The Ubuntu OpenClaw service
still selects managed bundle `ef95f310052df9d28ec534f28f25a17d2067189e`.
The running process's allowlisted runtime-root field and the managed
collector source confirm that deployment boundary.

A replay of the 11 native command completions from ProjectSites manual
run 46843152940 used the same reconstructed gateway JSONL stream for both
classifiers. The live source reported one explicit eligible, one raw
eligible, seven exact, and two unknown completions. The published
classifier at `eb993c47` reported the same eligible counts, one exact,
and eight unknown. Both reported zero failed completions.

Promote the correction through the managed gateway bundle after qualifying
the exact staged files and verifying rollback. The staged run and live
canary must preserve the configured agent inventory, provider route,
permissions, and Langfuse Cloud endpoint. Before activation, confirm that
gateway and Paperclip execution and write custody have drained. After
activation, match the process pin and a fresh Cloud observation to an
independent retained-session replay. Keep scheduled interception evidence
separate from a manually dispatched canary.

Priority is high because production telemetry still overstates exact
classification. The correction is already published, and its staged versus
live classifier behavior is reproducible. Activation depends on a
qualified managed bundle and an idle release window.

## Qualify the staged bundle on Ubuntu

Staged revision `4b00f3775d1fa056e77f2048bcdc19172e2da7e7` in the
existing managed release directory. All 26 files matched their Git SHA-256
digests. The staged gateway, plugin, and launcher passed syntax checks.
Two isolated native Codex turns used the approved subscription route.
Both returned four command completions with one explicit eligible, one raw
eligible, one exact, and one unknown. The first turn attempted Cloud
delivery without inheriting the service TLS configuration. Its receipt
remained local and the Cloud query found zero observations.

The second canary inherited the service TLS and journal settings. It
exited zero and Cloud delivery returned HTTP 200. Langfuse Cloud
observation `2ce769a5f781465d` matched all four command classifications,
collector provenance, six RTK counters, and five actual provider usage
fields. All 26 staged file modes and digests matched before and after
execution. The disposable worktrees were removed and the private
receipts were retained. The production gateway still uses `ef95f310`.

## Prepare rollback and check the live activation boundary

The production Ubuntu gateway was active at PID 1825274 and selected
`ef95f310`. Repeated status calls reported four active root requests and
zero cron runs, session mutations, terminal persistence operations,
lifecycle writes, and write-custody entries. The nonzero root count
kept the activation gate closed.

Private snapshot `gateway-rtk-classifier-rollback-4xxe1sgk` retains the
paired OpenClaw config and RTK systemd drop-in. Both copies matched the
current source bytes and the manifest recorded their original modes and
runtime revision. The live service retained its existing settings.

The paired activation and rollback were rehearsed in a disposable Ubuntu
directory. The candidate substituted exactly one revision literal in
`plugins.load.paths[0]` and one in the RTK systemd environment pin.
OpenClaw's installed configuration validator exited zero against the
candidate. Reversing the two substitutions reproduced the live bytes.
Restoring from the private backup also reproduced both live files and
their original modes in the rehearsal. The live files stayed byte-identical.
Live status sampled seven and then six active root requests, with zero
write custody, so the release remained staged.

The activation preflight now has an independent Paperclip database
readback. A statement-time-limited, read-only query against the configured
local PostgreSQL instance found three queued or running heartbeats, zero
unexpired execution workspace leases, and three unreleased environment
leases. OpenClaw separately reported six active roots and zero write
custody at the initial check. Both sides of the drain gate were closed.
The paired rollback snapshot still matched the live configuration and
systemd drop-in byte for byte.

A third staged canary used the ordinary Claude DeepSeek route and returned
one filtered and one exact payload. The raw artifact recovered 19,641
bytes after accounting for the Claude hook's trailing newline boundary.
Langfuse Cloud observation `80956ba0ca731e8f` matched all five hook
counters. The hook itself created two bytecode files inside the staged
bundle. The gateway now invokes both Claude observation hooks with
`python3 -B`. The adapter fixture verified the two hook commands, and
an isolated invocation of the actual hook kept its directory cache-free.
Bundle activation awaits staging and verification of the corrected pins.

Ubuntu staged the corrected revision
`c2c853cc839eac4f59fcd1a1df497946ec7a9c84` and verified all 26 Git
digests and syntax checks. A fresh Claude DeepSeek canary completed one
filtered and one exact Bash call. Cloud observation `fb4e91a98ad776ae`
matched all five hook counters with HTTP 200 delivery. All 26 file modes
and digests were identical before and after the native run. The corrected
installation remains staged pending the live activation gate.

The corrected `c2c853cc` bundle passed hosted control-plane and publish
checks, then repeated the staged native Codex controls. It ended at
exit zero with four completions. One explicit command was eligible,
one raw command was eligible, one was exact, and the compound control
was unknown. All 26 files retained their modes and digests. Cloud
observation `8a436494f23d4e0b` matched those classifications, six RTK
counters, and five provider usage fields. The observations API returned
the record on the follow-up read after HTTP 200 ingestion.

The live drain check still reported two gateway roots and no write
custody. Paperclip reported one active heartbeat, one unreleased
environment lease, and zero unexpired workspace leases. Activation was
held while those operations remained active.

The drain gate briefly passed with zero gateway work and zero Paperclip
heartbeats and leases. The paired pin change started the candidate
gateway. Its HTTP listener appeared 55 seconds after service start, just
after the readiness loop had exhausted its attempts. The guard restored
both prior files and restarted `ef95f310`. The restored gateway returned
healthy with all 35 agents and no degraded plugins. A later preflight
encountered a transient status RPC failure before any file write.
The next successful status sample showed one active root request. Future
activation should wait for the listener within a wall-clock readiness
window and recheck the entire drain gate.

## Activate and verify the corrected gateway

The held activation lock confirmed zero OpenClaw work and write custody, and
zero Paperclip heartbeats, workspace leases, and unreleased environment
leases. The paired configuration and service drop-in selected
`c2c853cc839eac4f59fcd1a1df497946ec7a9c84`. The longer listener-first
readiness window admitted the restart. Systemd main PID 2549794 reported
the new pin and the original US Langfuse Cloud endpoint. RPC reported
the same 35 agent IDs and zero degraded plugins. Both live files matched
the paired substitution and their original modes. The retained prior files
still matched the rollback manifest.

GitLink manual canary [46854527833](https://github.com/heymegabyte/gitl.ink/actions/runs/46854527833)
passed on Ubuntu runner 03 and preserved its caller commit. The hosted
artifact matched the runner receipt by SHA-256. A read-only replay of the
native transcript using the installed classifier reproduced all 15
completions, including one explicit eligible, one raw eligible, three
exact, ten unknown, and zero failed or declined. The deliberate compound
control ran once at exit zero. The managed bundle retained 26 files.
Langfuse Cloud observation `7741a546b42b1283` matched all counts, the
collector stamp, five estimated saved tokens, and actual provider usage.
The scheduled caller run remains separate from this manual verification.

## Verify live Claude filtering and recovery

GitLink manual run [46855147619](https://github.com/heymegabyte/gitl.ink/actions/runs/46855147619)
completed through the live Claude DeepSeek route. The native transcript
showed that Claude chained the requested search with another command.
The hook reported zero eligible commands. The hosted and runner
receipts matched, and Cloud observation `11f222d2b1703ddf` matched all
five hook counters.

The larger deterministic fixture in
[46855502748](https://github.com/heymegabyte/gitl.ink/actions/runs/46855502748)
produced a standalone filtered result. The live hook presented 1,144
of 23,391 bytes. The adapter recovery command restored every hook byte,
matching direct ripgrep at the trailing newline boundary. The installed
bundle retained 26 files. Hosted and runner receipts matched, and
Cloud observation `654e74ce66c4a354` matched all hook counters.

The workflow correctly failed its completion gate because Claude tried
native `rtk recall` against an adapter artifact reference. The shared
fleet prompt now names the recovery command for the displayed adapter
store and reference. The prompt fixture verifies that instruction.
The live hook's filtering and recovery passed independently of the
failed completion report.

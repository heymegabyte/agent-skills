# Restore the RTK Langfuse ingestion route

## Evidence

The public homepage, health endpoint, and OTLP path at `langfuse.megabyte.space` returned HTTP 503 on November 30, 2026. The public health response was dynamic and titled “Site not available.” Querying the known Coolify proxy locally with the Langfuse Host header produced the same status and title as an unallocated control hostname. The read-only Coolify registry queries found no matching application or service, and Docker reported no Langfuse container on that host. The local Langfuse connector had no configured credentials. This is evidence of a missing application route on the inspected proxy, while the intended service host and persistence location remain unverified.

## Scope and ownership

The Codex integrator owns identifying the existing Langfuse origin and restoring the approved route for the RTK rollout. This is high priority because the candidate gateway’s telemetry is ready for remote verification. Depend on the authoritative deployment inventory, existing credentials broker, and the intended persistent service configuration before any route or deployment change.

## Acceptance

- Resolve the intended owner, origin, deployment record, and existing data custody before making a mutation.
- Verify the approved origin directly and through the configured public health route. Keep exporter credentials in the existing broker.
- Send one synthetic RTK canary and read its trace back from Langfuse with the run identity and allowlisted counters. Confirm raw output and command arguments are absent.
- Verify the gateway remains healthy and can complete work when ingestion is unavailable. Record the exact deployment and rollback evidence.

A follow-up found no Langfuse Docker volume or matching service Compose file on the inspected Coolify host. The public Langfuse hostname and a deliberately unallocated control hostname also returned the same DNS edge addresses, HTTP 503 status, and default page title. Those shared addresses provide no origin attribution. The Cloudflare inventory connector rejected the zone query with code 9103 under its current configured credentials, so the explicit DNS or tunnel record could not be read there. The deployment record and persistence location are still required to identify a safe restoration target.

A live Ubuntu outage canary ran the staged `ea5906ef` backend over Claude DeepSeek against the configured public Langfuse endpoint. The model returned the expected final token and exited 0. The backend retained a private delivery receipt with `attempted: true` and `httpStatus: null`, alongside one observed eligible Bash payload, 7,913 raw bytes, 475 presented bytes, and 73 ms of presentation time. The synthetic token was absent from the delivery receipt. This establishes fail-open behavior during the current outage. The canary did not receive an HTTP response, so it provides no ingestion evidence. An earlier attempt did not produce the expected delivery record and was excluded from the successful canary result.

The latest public health probe still returned HTTP 503. The local MCP health call confirmed the configured public hostname and no configured connector credentials. The Cloudflare zone connector still returned code 9103. The registered Ubuntu Coolify repository provided new deployment evidence. Its platform roadmap lists a self-hosted Langfuse, ClickHouse, and S3 stack as planned work, and its tracked files expose an exporter helper without a Langfuse deployment manifest. The neighboring Coolify host configuration and Cloudflare repositories yielded no tracked Langfuse references. This supports treating the inspected Coolify stack as a planned destination until an authoritative deployment record identifies an existing origin and its data custody. No DNS, deployment, or credential changes were made.

The two successful OpenClaw 1.0.9 production OpenCode canaries (`rtk-109-long-f2bca536f1` and `rtk-109-json-253d51e965`) both retained valid local RTK receipts. Each same-run Langfuse delivery record returned HTTP 503. This establishes that the remaining remote ingestion failure also affects the newly qualified OpenCode route.

The OpenClaw 1.0.16 production canaries confirmed the remote route still returns HTTP 503. Both attempted deliveries matched the trace IDs in Ubuntu's private telemetry archive, and both model turns completed with recovered RTK output. The active spool had already been rotated into that archive. The OpenCode archive entry included a synthetic command path in a tool event title. The gateway now omits tool events from the telemetry spool and preserves them in the private compute record. The adapter regression verifies that the private title stays in the compute record and that the spool retains the run identity and RTK counters without the title. Gateway rollout and a fresh archived receipt check remain open. The historical archive was preserved.

Gateway 1.0.17 at `49af6d782513eb4b11d0452d8c66033747f65b91` passed hosted run `46489375645`. All fourteen staged files matched Git. With no active gateway work, write custody, or queued or running Paperclip heartbeat, the owner updated the plugin path and systemd runtime root together and performed one restart. Preflight and readback confirmed the same 35 agent IDs, healthy status, zero degraded plugins, and the new runtime pin in the service process. Both previous declarations are preserved in `gateway-paired-rollback-q7xz0xw1`.

Live ordinary OpenCode run `rtk-manual-87NLr9` reduced 15,012 bytes to 869 and recovered independent stdout exactly. The model returned the correct final match. The private compute event contained the synthetic fixture path. The matching local spool entry retained the run ID, trace ID, and RTK counters with neither events nor the fixture path. The delivery receipt still reports HTTP 503. This verifies the deployed local privacy fix and continued fail-open behavior while remote ingestion remains unavailable.

## Deployed gateway archive evidence

The public health route still returns HTTP 503. A bounded read of the Ubuntu telemetry archive found one retained RTK trace from the deployed OpenClaw 1.0.17 CLI. Its `adapterSha256` exactly matched the installed immutable bundle's CLI. The trace's `adapterRevision` instead held the agent-skills checkout revision `0de44b6d`; querying that field for the bundle revision would have missed the deployed trace. The matching delivery receipt recorded HTTP 503, and the archive entry retained RTK observations without top-level tool events, command, stdout, or stderr fields. The active spool was empty. The archive was private and at its 500-entry retention limit, so these counts describe retained evidence only.

Use the executable digest to attribute existing traces to the deployed bundle. Before declaring ingestion restored, verify that a fresh trace can be joined to the deployment and read back remotely. An empty active spool or a matching local archive record does not prove remote delivery.

The OpenClaw 1.0.19 Claude delivery receipt for `rtk-manual-SbnO0f` matched one record in the private 500-entry telemetry archive. The backend digest and counters matched the compute record, and the archived entry omitted tool events, commands, output fields, and the synthetic workspace path. The remote receipt was HTTP 503 and the active spool was empty after rotation.

The gateway integration owner will also keep free-form CLI failure diagnostics in the private compute record. Those strings may contain provider-supplied output, so the local telemetry stream should carry the fixed attempt counters instead. New spool files should begin with owner-only access. Acceptance requires a subprocess test that keeps a synthetic diagnostic in compute, excludes it from the telemetry spool, and verifies private file creation. No remote route changes are needed for this patch.

Gateway package 1.0.20 carries the private spool creation modes and free-form diagnostic exclusion together with the sanitized CLI attempt counters. Stage it from the published revision with both content and executable-mode verification, then use the guarded paired activation with the existing 1.0.19 rollback. Verify ordinary gateway work still completes during the remote outage and that the archived same-trace record retains counters without diagnostic text.

Gateway 1.0.20 at `7cfa713b7bddcb0eda859678833f63473577a9c8` passed hosted run `46529935471`. All 14 staged files matched Git in content and owner executable mode. Guarded activation found no active gateway work, custody, queued or running Paperclip heartbeats, or workspace leases. Service PID `1449802` read the new paired declarations with all 35 agent IDs and zero degraded plugins. The retained rollback is `gateway-paired-rollback-hl28hv_7`.

Live Claude run `rtk-manual-C4Ettg` completed with one native persisted payload and zero confirmed eligible filter results. Its same-trace local spool entry kept the matching counters and the one accepted attempt without free-form failures, tool events, or the fixture path. Live OpenCode run `rtk-manual-Vg62j6` matched the deployed backend digest, reduced one eligible result from 30,156 to 891 bytes in 124 ms, and recovered independent output byte for byte. The model returned the expected token. That run's same-trace mode-0600 spool record retained one accepted attempt and the RTK counters without the fixture path, token, failures, or events. Both remote deliveries returned HTTP 503. Local telemetry privacy and fail-open execution are verified on 1.0.20. Remote origin and ingestion remain open.

A shorter native Claude DeepSeek fixture verified the eligible path on the live 1.0.20 gateway. Run `rtk-manual-x7xMZ1` matched the deployed backend digest and returned the expected model marker. The hook reduced 4,563 bytes to 843 in 20 ms. One private artifact under native session `19a9eea3-1548-4e77-a0dd-3bb59f16a8ec` matched independent stdout under Claude's trailing-newline normalization, and the shared profile created no duplicate store. A verifier initially expected the OpenCode Bash count field; the retained Claude record instead has one completed Bash payload and one confirmed eligible command. Its same-trace mode-0600 spool entry matched RTK counters and one accepted CLI attempt, with no failure text, tool events, fixture path, or marker. Remote delivery returned HTTP 503.

The live 1.0.23 OpenCode and Claude canaries each joined exactly one retained telemetry archive row through their delivery trace ID and backend digest. The archived attempt and RTK counters matched both compute records, while the rows omitted tool events, failures, commands, and output. Both remote deliveries still returned HTTP 503. The Langfuse spool and archive were mode 0600. The separate eight-pillar spool was empty and mode 0664. The owner-only mode was corrected on its existing Ubuntu inode and verified without truncating or replacing it.

The remaining source issue is in shared telemetry writers. The Paperclip runner's Sentry and PostHog append paths and the archive rotator can create telemetry files with the caller's default mode. Update these creation paths to use owner-only permissions and verify on a disposable spool under a permissive umask. Keep existing retention and producer behavior. The mode correction above addresses the current inode and does not establish mode on later recreation.

The Paperclip runner now requests mode 0600 when creating either spool through its Langfuse, Sentry, or PostHog paths. Both archive rotators request the same mode for new archives and for any spool recreated during rotation. The shared rotation function was also missing bindings for its filesystem and path calls. Those now use the module's existing imports. A disposable invocation under umask 000 verified a mode-0600 archive, byte-exact retained data, and an empty mode-0600 source spool. Syntax checks passed for the Paperclip runner and the fleet reconciler. This verifies source behavior and leaves service synchronization and remote ingestion open.

Applied only the published `4b4e7c55` telemetry hunks to the installed Ubuntu checkout after the patch passed its context check. The checkout already had local changes, so the existing file versions and the exact patch were retained in `telemetry-mode-rollback-8MnuaZuZ` and the full checkout was left in place. Reverse patch verification and both syntax checks passed. A disposable test imported the installed rotator under umask 000 and retained the latest 500 of 505 synthetic rows byte for byte in a mode-0600 archive. The source spool was empty and mode 0600 afterward. Existing Paperclip MCP processes remained running. Fresh processes will read the patched source, while live writer verification and remote Langfuse readback remain open.

Fresh Ubuntu Node processes exercised the installed Paperclip runner's Langfuse, Sentry, and PostHog JSON-RPC append handlers. Each used a disposable source copy with only its home path redirected. This isolated the spool and skipped existing service credentials. Under umask 000, each handler wrote exactly one synthetic record and created its spool at mode 0600. The test verified the new-process writer behavior without restarting active production processes. It exercised local spooling and did not establish remote delivery.

The spool creation check is now part of the existing control-plane CI. Hosted run `46547824800` for `50dce3bc` passed the control-plane unit suite and pinned RTK contract. The job log confirms the new Paperclip writer test ran in the 61-test suite. A fresh read of the configured public Langfuse health endpoint still returned HTTP 503.

## Langfuse Cloud destination

The rollout owner confirmed that Langfuse Cloud is the intended destination.
The existing Ubuntu broker credential pair authenticated to the US Cloud
project endpoint with HTTP 200. The EU endpoint returned 401 using the same
pair. Use the US Cloud origin for the gateway and Paperclip defaults, retain
explicit host overrides, and leave the broker keys and local journal in place.
A synthetic OTLP span sent from Ubuntu returned HTTP 200 with no rejected
spans. Qualify the live gateway route and exact observation readback before
closing the rollout. The retired domain's origin mapping is unnecessary for
this Cloud path.

Ubuntu's authenticated Observations v2 query read back exactly one span
with trace ID `43696c5aabbd57b3a059e7ab59520267` and span ID
`f9cc280cdc0a3692`. This proves synthetic Cloud delivery and readback
with the existing keys. Gateway PID `3570042` still selected the earlier
runtime bundle when inspected. Production service activation and a
gateway-generated eligible RTK trace remain pending.

Ubuntu exercised the published `c36cec80` gateway exporter implementation
with synthetic RTK counters and a private disposable SQLite journal. The
probe exposed the emitter in a temporary copy and skipped the CLI entry
point. Node's default trust store returned `SELF_SIGNED_CERT_IN_CHAIN` on
the Cloud health endpoint. Repeating with the running gateway's managed CA
settings delivered HTTP 200 and retained the local receipt. Observations v2
read back trace `9877d86824684fdd79b93dde19835d4e` with both byte counters.
The synthetic private diagnostic sentinel was absent from local and remote
readback. Production activation and a real routed RTK turn remain open.

The first guarded gateway-only host override passed the zero-work, custody,
heartbeat, and lease checks. Its readiness loop was too short for the
gateway's observed startup time, so it restored the previous service
environment. The failed override is retained in
`cloud-rollback-RXcyx7v3`. The restored service reached healthy RPC with all
35 agents. A later readback found one active root request, so the longer
readiness retry did not apply the override or restart the service.

The longer guarded restart activated the Ubuntu gateway's
`81-langfuse-cloud.conf` telemetry-only environment override. PID
`665781` loaded US Cloud, retained the same 35 agent IDs, and reported zero
degraded plugins. The previously verified 1.0.27 gateway bundle was kept
in service. The existing activation lock, write-custody guard, and
Paperclip run and lease checks passed.

Live RPC run `rtk-cloud-live-ii6050fu` completed on the existing router
through Claude DeepSeek. One eligible Bash result went from 23,050 to
1,281 bytes in 103 ms. Recovery matched every callback byte after
Claude's final-newline normalization. The live journal contains the
adjacent same-trace delivery pair, and Cloud returned HTTP 200. The
authenticated Observations API read back one matching observation for
trace `c547b6e6e5b7460dda25838d8d3f1306`, verified both byte counters, and
contained neither the fixture marker nor its private log path.

Ubuntu's installed Paperclip runner accepted only the published
`c36cec80` Cloud default hunk. Reverse patch and syntax checks passed.
The previous runner and exact patch are retained in
`paperclip-cloud-rollback-bNbltTjp`. After checking the singleton socket
had no connected clients, the old Langfuse child was recycled. Its existing
broker and listener stayed in service. Health through that socket now
reports US Cloud and the SQLite journal. The connector reports no
configured credentials, and its trace-ingest tool is local spooling.
This verifies its effective destination setting and local transport.
Remote readback is verified for the gateway exporter. The separate
SSH-owned legacy process remains live.

The owner Mac has a separate workstation-client replay spool. Its existing JSONL file allowed group and other reads. The owner verified the path and file type, tightened the directory to mode 0700 and the file to 0600, and verified the byte size remained 474,226. The TypeScript client now requests owner-only modes on spool directory creation, initial append, and recreation during replay. The spool failure fixture verifies the directory and file modes. The queued records were neither replayed nor removed during this change.

The Mac spool-drain LaunchAgent declares neither Cloud key. The workstation client now returns queued counts without posting or rewriting the spool when credentials are missing. A fixture verifies byte preservation for both a valid trace and a trailing partial row. A direct invocation on the private Mac queue with credentials explicitly absent confirmed zero replay and identical bytes before and after.

The workstation client still uses the legacy trace-ingestion path. [Langfuse's compatibility matrix](https://langfuse.com/docs/compatibility) dates the Cloud shutdown of legacy trace events to November 16, 2026. The [server implementation](https://github.com/langfuse/langfuse/blob/main/web/src/pages/api/public/ingestion.ts) can return HTTP 207 with event-level rejection. The workstation client now requires confirmation of the exact event on a 207 response. A regression fixture verifies that a rejected event stays queued through a replay attempt. The remaining workstation change is to use OTLP v4 and prove delivery with a synthetic same-trace readback before replaying historical data. That cutover requires a verified project binding, stable event-to-span identity, and preservation of the queue whenever acceptance is unknown.

The workstation client now sends Langfuse Cloud traces via OTLP v4, using stable trace and root span IDs derived from the event ID and requiring a successful response with no rejected spans. Explicit non-Cloud hosts retain their legacy transport. Cloud's default spool uses a new filename so the historical local queue is not picked up automatically. The rejection fixture verifies that retry sends the same span and removes it only after acceptance. The owner Mac used its existing broker keys for a synthetic US Cloud trace `aeeb3782ee710699b4ede89452495183`. Project lookup and ingestion returned HTTP 200, and the Observations v2 API returned exactly one matching trace and name with `fields=core,basic`. No historical rows were sent. Scheduled authenticated replay and historical queue project binding remain open.

A local schema-only inventory of the Mac legacy file found 1,274 parseable entries. Of these, 1,272 report missing credentials, 1,165 are prompt hydration, and 27 carry input or output fields. None carries a destination or project identifier in the envelope or inspected event metadata. The contents remain local. New default Cloud queue filenames now use a digest of the endpoint and public key, with a distinct unbound queue when the public key is absent. A fixture verifies that changing the public key or region cannot pick up the other default queue. A public-key rotation therefore also requires explicit reconciliation of its previous queue.

The installed Mac LaunchAgent is configured to invoke `~/.local/bin/langfuse-safe-ping` every 300 seconds. A process-scoped canary ran that exact executable with broker credentials and an isolated default project-bound spool. A forced HTTP 503 first queued one synthetic event. The helper reported healthy, replayed one, and left zero queued. Its US Cloud Observations v2 readback matched exactly one observation for trace `498ebe6c7d17c5382354ffde4ccf4b30`. The historical file had the same digest before and after, and the transient fixture was removed. This verifies the installed executable with credentials supplied for one run. Scheduled activation remains open because the registered job has no broker-key handoff and the current JSONL replay can overwrite an append from a concurrent producer between its snapshot and rewrite. Before activation, verify that concurrent producers survive replay and that the existing interval and LaunchAgent identity are preserved.

The default project-bound Cloud queue now uses owner-only SQLite. Producers insert independently while replay claims one row at a time with an expiring token. The drainer acknowledges only rows it still owns, releases failed sends, and stops at the initial sequence cutoff. A test delays one send while another drainer checks the claim and a producer inserts a later record. Both entries are delivered once in order across the two drains. The installed Mac helper also replayed one isolated SQLite event to US Cloud with zero remaining, trace `cde126edde8ba8574a8d145ced0b63f1`. The default spool directory contained only the historical JSONL file before this change. Existing explicit JSONL paths retain their previous format, and the historical file remains local. The recurring job still needs the broker credential handoff.

Install Doctor published `33e71f05` on its default master branch. The workstation helper retrieves the existing key pair through the broker only for the verified US Cloud origin when neither key is supplied, and uses the default project-bound SQLite queue. macOS uses the system CA trust store. The owner Mac installed the exact published bytes, retaining the previous helper in `langfuse-helper-rollback.Fclfl2`. The existing LaunchAgent kept its label and 300-second interval. A non-replacing kickstart returned authenticated health, then a second kickstart replayed one deliberately queued synthetic record with zero remaining. US Cloud returned exactly one matching observation for trace `bb1ef6400044b2994644042d71c055c6`. The historical queue digest remained identical. No keys were written to the plist or shared service environment.

The gateway delivery receipt now records OTLP acceptance independently of HTTP status. An HTTP 200 with a positive rejected-span count records rejection, while a malformed or unavailable acknowledgement remains unknown. The isolated adapter process test checks accepted, rejected, and malformed HTTP 200 responses alongside the same Bash receipt contract. This is a source and test change. A future immutable gateway release must carry it before live delivery receipts can use this field.

Gateway 1.0.28 at `13c55453a0eff3a3a59ff14356e617631571d43a` passed hosted control-plane run `46790329844` and publication run `46790329821`. All 15 staged files matched Git bytes and executable modes. Activation under the existing lock verified zero gateway work, write custody, queued or running Paperclip heartbeats, and active leases. Main PID `770364` loaded the new immutable bundle and retained the US Cloud override. RPC reported the same 35 agent IDs and zero degraded plugins. The prior paired configuration is retained in `gateway-paired-rollback-oHCErm`.

The production router canary `rtk-accept-live-8cb_kz6_` used Claude DeepSeek and returned the expected marker. One eligible Bash command presented 1,282 of 23,050 bytes in 12 ms, with exact recovery of the callback payload after final-newline normalization. The private delivery receipt recorded HTTP 200 and `remoteAccepted: true` for trace `6d444f3b6821920c17a5a7b5557795ba`. The two adjacent journal rows and one US Cloud observation joined on the same trace. Cloud readback matched both byte counters and excluded the fixture marker and private path.

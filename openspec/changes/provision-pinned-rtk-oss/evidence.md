# Verification

On macOS arm64, an isolated prefix installed the official archive offline and returned `rtk 1.2.1`. A repeat install preserved the binary inode. A corrupt cached archive was rejected and the existing binary still executed. Deactivation removed the managed symlink. An unmanaged executable at the same path was preserved. Linux bootstrap passed `bash -n`. No remote bootstrap or active harness profile was exercised.

The approved OpenCode launcher reached both LiteLLM model routes but each readiness request failed with a server error. References were `err_8fc76742` for DeepSeek V4 Pro and `err_9d8f76e2` for DeepSeek Flash. The local installer was implemented in the Codex session after those readiness failures.

## Reachable host provisioning

Using the installer from revision `14320e14`, the owner Mac installed the verified cached macOS arm64 archive. Legion, OMEN, and Ubuntu Proxmox each installed the pinned Linux x86_64 musl archive with SHA-256 `44aa460c4827d206d11405c652832c9f7082edccfbc3a9f15a69a851e8a9e8b4`. All three remote hosts passed a second install with `--offline`, then resolved `rtk` on noninteractive SSH PATH and returned `rtk 1.2.1`. The owner Mac resolved the same version on its local shell PATH. Zen timed out during SSH banner exchange. No live harness configuration was changed. The SSH environment observations do not establish service environment or hook coverage.

## Live service PATH and Linux CLI contracts

On Ubuntu Proxmox, the running user services `agent-runner-01`, `agent-runner-02`, `agent-runner-03`, `openclaw-gateway`, and `paperclipai` each resolved the managed executable using the PATH read from their active main process. The resolved binary reported 1.2.1. The probe emitted only the unit, PID, resolved executable, and version. This establishes service PATH reachability. Child login, hook and scheduled shell execution remain separate checks.

Legion, OMEN, and Ubuntu Proxmox each passed the isolated Linux CLI contract on a repeated run, including 30 independent accounting histories and 3,890 to 89 bytes in the completed-output fixture. Their first parallel invocation returned raw output for that fixture, and the cause was not established. The verifier now includes the presentation classification to help diagnose recurrence. No harness was activated during these checks.

### Explicit-revision Linux verification

Legion, OMEN, and Ubuntu Proxmox fetched published revision `73afb4720b778862ff96c91091555a1dbb296dce`. The existing main checkouts had local changes, so each host verified the exact fetched revision in a temporary detached worktree. All 18 baseline RTK checks passed on each host. The worktrees were removed through Git. The broad fleet-sync command also rewrites MCP and SSH configuration and was excluded from this RTK-only verification. Managed live profile synchronization remains pending.

The runner-readiness command from published revision `d05180e5ffa9862ad19534019af59dc6e4810c59` passed on Ubuntu using the workflow's PATH and default verified cache. It reported RTK OSS 1.2.1 and the policy digest. The detached verification checkout was removed. This was an SSH reproduction of the job step. No GitHub Actions job was dispatched. The owner Mac also verified the pinned archive after it was copied from the canary cache to the managed default cache.

The installer now supports `pnpm rtk:setup --stage-only` to verify and prepare a pin beside another active installation. An offline macOS canary staged the verified 1.2.1 executable twice while a foreign activation link remained byte-identical. Normal setup still refused that foreign link. A second disposable canary verified that staging an already active pin is idempotent and that stage-only refuses to overwrite an active binary with mismatched bytes. Ordinary setup still repairs a corrupted executable that belongs to its own pin. This gives the 1.3.0 qualification a staging entry point. Atomic pin migration and fleet promotion remain separate checks.

Explicit pin replacement now checks the exact previous managed activation, verifies the candidate, and atomically swaps the link under the same lock used by managed deactivation. A disposable macOS arm64 test staged the upstream-verified 1.3.0 binary with the new installer logic, rejected a mismatched prior pin, ran two concurrent activations, and verified both observed versions and the rollback to 1.2.1. A concurrent reader observed only the two valid symlink targets and no missing activation. Both version directories remained available. The repository's default release pin is still 1.2.1.

Hosted job `142253684751` on `9dab7fe8` failed before RTK verification because GitHub's release download returned HTTP 618 `jwt:expired`. The installer now retries that response once using a fresh query on the same original release URL. The archive remains temporary until its pinned SHA-256 passes, and other HTTP errors keep their existing behavior. The provisioning owner verifies an expired first response, successful refresh with the correct bytes, and rejection of a wrong digest.

The pre-patch hosted run passed when its failed job was retried. The updated installer passed all 13 local setup tests, including the synthetic HTTP 618 and bad-digest controls. A disposable Mac arm64 stage verified the official OSS 1.2.1 artifact, then repeated successfully from the same verified cache in offline mode.

Published retry revision `d67840db` passed hosted control-plane run `46533954372`. Ubuntu, Legion, and OMEN each ran that exact installer source in a disposable prefix. Online and offline staging agreed on the official Linux x86_64 1.2.1 archive digest, neither stage activated the temporary binary, and the original executable resolution and version remained intact.

A separate Ubuntu test used the same installer with the verified 1.3.0 release constants in memory for a disposable prefix. It activated official 1.2.1, staged official 1.3.0, rejected a mismatched prior pin, activated 1.3.0 offline from cache, and rolled back to 1.2.1 offline. Both verified binaries remained present through rollback. The production pin and installed profiles were outside this transition.

On Legion and OMEN, a Claude projects default ACL produced mode-0600
native artifacts under the ordinary launcher and umask 0002. Fresh Bash
canaries on both hosts recovered 50,103 bytes each and returned the exact
marker. Disposable probes confirmed ordinary files outside the project
tree remained mode 0664. Ubuntu's Claude projects root and existing
gateway workspace passed the same inheritance check. Its first live
gateway canary could not reach the loopback WebSocket during a gateway
health incident. After the same gateway process recovered, fresh A11y
run `f2cdb51d-33de-4060-b4ee-e2a13dd93754` created a mode-0600 native
artifact, filtered 43,390 bytes to 1,712, and recovered every byte. It
returned the exact answer. Langfuse US Cloud observation
`f695755f7552d67e` matched all six counters. Provisioning for new Linux
Claude projects was published in
[Install Doctor](https://github.com/heymegabyte/install.doctor/commit/9212c599).

The existing-project migration verified private default ACLs on 16
Legion, 15 OMEN, and 131 Ubuntu Claude project directories. None remained
writable by group or other. The migration removed group write only from
owner-owned directories whose group had one primary member and no other
members or extended ACLs. Each changed directory produced mode-0600
files in a disposable inheritance probe. Private host manifests preserve
the prior mode and ACL for rollback.

Ordinary Claude launches from existing project directories independently
recovered 60,695 bytes each and returned the expected marker on Legion
(`92191564-8e76-432b-8d17-d8258080ccc6`) and OMEN
(`358d05ad-9d6a-428f-8585-1650de7e550d`). Each made one Bash call and
wrote the native artifact with mode 0600. This exercises existing
directories as well as the previously verified fresh-directory path.

The Install Doctor commit's hosted signed-bootstrap, Linux, and macOS
jobs concluded with failures. The signed-bootstrap offline inventory
assertion also failed on the parent revision. The isolated Linux
provisioning test and live host checks remain the evidence for the ACL
change. Hosted provisioning acceptance is unresolved.

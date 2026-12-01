# Protect local work during fleet harness synchronization

The Codex integrator owns this change. Priority is high because source verification currently checks the initiating checkout and installed link only. The subsequent host preparation can replace the canonical remote directory, and the sync uses an rsync deletion pass. On Ubuntu, Legion, and OMEN, the current remote checkouts contain respectively 64, 1, and 2 porcelain status entries. All three already have the current OpenCode user-level RTK rule. A full sync from the newer source could discard remote work to repair a separate checkout-level discrepancy.

Limit the change to destination custody in the existing explicit-revision sync. Depend on the existing SSH inventory, local publication check, and managed instruction ownership. Keep auth, SSH, CA, and unrelated convergence behavior under the existing owner. Preserve the recorded remote work before any migration or replacement. A narrowly scoped managed instruction update can proceed independently when its current content differs and the target owner authorizes it.

## Acceptance

- Add read-only destination checks that distinguish absent, clean managed, dirty, divergent, and ambiguous paths. Return host-level receipts without exposing sensitive path contents.
- Preserve staged, unstaged, untracked, ignored, and unpublished work, including branch history. Verify an immutable rollback or bail out before any destination mutation.
- Recheck custody at the actual mutation boundary. Surface an unreachable or failed destination explicitly. Keep the remote installed link and previous verified checkout recoverable when synchronization fails.
- Exercise production-shaped disposable fixtures for a clean update, dirty and divergent refusals, unexpected link targets, failed transfer, repeated sync, and rollback. Reconcile the three Linux hosts only after each destination's local work is accounted for.

The read-only first increment adds `--check-destinations` to the existing explicit-source command. It reports one state per configured remote and exits 1 if any destination requires review. The fixture covers absent, clean selected, different revision, ambiguous link, and staged, unstaged, ignored, and untracked contents. A read-only fleet run reported local work on Ubuntu, Legion, and OMEN and an unavailable Zen destination. Mutation gating, race protection, and rollback are still pending.

The sync entry point now stops before credential lookup or fleet convergence when a destination needs review. Already selected remote checkouts skip transfer and are checked again before the sync would write. For absent destinations, the command exports a clean Git checkout into a private staging directory, checks transfer success and remote revision, then publishes without overwriting an existing destination or installed link. The Ubuntu fixture verified incomplete and competing destinations are preserved, plus successful publication and repeat refusal at the low-level activation boundary. Existing different-revision checkouts still need a custody-preserving upgrade path and rollback.

Repeat `--target <configured-host>` to scope destination checks, checkout synchronization, and convergence to explicitly selected hosts. The default remains the full fleet. The live read-only check selected OMEN and Ubuntu, with Ubuntu supplied twice, and returned exactly those two local-work receipts once each. Unregistered host names are rejected before any connection. Scoped convergence does not generate SSH keys on other fleet targets.

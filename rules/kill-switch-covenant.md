---
last_reviewed: 2026-11-11
superseded_by: null
name: "kill-switch-covenant"
priority: 2
pack: "security"
triggers:
  - "cron"
  - "background job"
  - "autonomous"
  - "scheduled"
---

# Kill-Switch Covenant — Nothing Runs Forever Unattended

Every scheduled, autonomous or long-running operation needs a visible stop, durable audit history and explicit expiry before activation.

## The three guarantees

- **Pause.** Provide a one-action control for authorized operators. Persist the stop in authoritative state and reject new and pending actions while paused.
- Check stop state before dispatch, retries, resumption and irreversible effects. Refuse protected actions if the current state cannot be verified.
- Cancel in-flight operations where supported. Show pending cancellation until confirmed and reconcile completed effects before retrying or resuming.
- **Audit.** Keep scoped actor, target, reason, revision, time and result. Exclude secrets and private arguments. Report failed stop requests explicitly.
- **Expiry.** Require deliberate renewal of time-limited capabilities. Deny expired work even if a queued message still exists.

## The rule

- Apply to workers, agent loops, computer-use sessions, device credentials, background jobs and deployment automation.
- Keep cron schedules for monitoring only. Route remediation to separately authorized work. Do not let a monitor silently renew its own lease.
- A feature flag qualifies only when every execution path enforces the authoritative stop. Test stale caches, overrides, queued retries and expired leases.
- Record propagation time and unresolved work. Verify recovery at controlled volume and retain evidence of every transition.

See [[computer-use-safety]], [[ai-agent-security]], [[full-autonomy]], the `healthchecks-monitor` skill and [[feature-flags]].

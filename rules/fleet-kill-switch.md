---
name: fleet-kill-switch
description: "Use when operating or designing the agent control plane — one authoritative action pauses ALL fleet dispatch, audits in-flight work, and logs the reason; heartbeats + a stale-lease reaper keep it live. The agent-control-plane sibling of the product kill-switch covenant."
last_reviewed: 2026-12-26
priority: 2
pack: core
triggers:
  - "kill switch"
  - "pause the fleet"
  - "stop all agents"
  - "emergency stop"
  - "heartbeat"
  - "stale lease"
paths: ["*"]
---

# Fleet Kill-Switch + Liveness

A 173-agent fleet with real credentials needs ONE authoritative stop. This is the control-plane sibling of [[kill-switch-covenant]] (which governs product features) — it governs AGENT dispatch. Nothing runs forever unattended.

## The three guarantees (for the control plane)

- **Pause.** One operator action sets an authoritative fleet-stop in Paperclip. The dispatcher checks it before every claim/dispatch/retry and refuses new + pending work while paused. Checking the stop before dispatch is mandatory ([[autonomous-ceo-fleet-operations]]).
- **Audit in-flight.** On pause, enumerate active leases/jobs with owner + state; show pending-cancellation until confirmed. Reconcile any completed effect before resume. Log actor, reason, time (redacted).
- **Expiry + liveness.** Every running agent heartbeats; a stale-lease reaper releases leases whose owner is provably dead (per [[error-recovery]] recover-uncertain-runs — a timeout alone never proves exit). Time-box capabilities; deny expired work even if a queued message exists.

## Interaction with the always-on loop

- A paused or over-budget project is NOT "idle" — the [[autonomous-ceo-always-on-project-progression]] coverage loop must NOT auto-restart it without clearing the stop. The kill-switch outranks continuous-coverage.
- Budget hard-stops ([[agent-task-cost-governance]]) and the fleet-stop are both authoritative; either pauses dispatch. Crons observe only — a monitor never silently renews its own lease.

## Verify

- Does one action actually halt new dispatch AND surface in-flight jobs? Test a stale cache, a queued retry, and an expired lease — each must still honor the stop. A flag that some path ignores is not a kill-switch.

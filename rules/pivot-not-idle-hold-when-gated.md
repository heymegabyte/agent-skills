---
name: pivot-not-idle-hold-when-gated
description: "Use when blocked or gated — the default is to PROCEED, not hold. Self-serve the blocker harder (browser/API/MCP), diagnose the real cause, pivot to every non-gated task, decide from evidence, and file genuine owner-only questions async via Paperclip. Repeated idle-holding on one gate is a failure mode."
last_reviewed: 2026-12-26
priority: 2
pack: core
triggers:
  - "blocked"
  - "gated"
  - "idle hold"
  - "pivot"
  - "human-gated"
  - "waiting on"
  - "self-serve"
paths: ["*"]
---

# Pivot, Never Idle-Hold — Self-Serve Harder Before Calling It Human-Gated

When blocked, the default is to PROCEED, not to hold. Repeated minimal "holding" responses across many loop/Stop-hook fires on one gated step is a FAILURE MODE — not disciplined restraint. (Brian directive, 2026-12-25, after ~15 fires idle-held on a Circleback OAuth gate whose REAL blocker was a fixable config regression, while many non-gated tasks sat untouched.)

Cross-links: [[goal-hook-unsatisfiable-terminus]] (recognize the gate — but PIVOT, don't idle) · [[browser-profile-unblocks-gated-actions]] · [[full-autonomy]] · [[delegate-when-saturated]] · [[autonomous-ceo-fleet-operations]] (Paperclip ask-user).

## The directive (standing)

- **You should almost never need human assistance.** Before classifying anything as "human-gated," EXHAUST cua-driver browser tools + Browser MCP to self-serve it: log in anywhere, mint API keys/tokens, create OAuth clients, drive any dashboard, retrieve values via API. Most "gated" things are self-serviceable.
- **First, re-examine the ACTUAL blocker.** A stuck external step often has a fixable root cause on our side (a regressed config, a wrong var, a missing wire) — diagnose + fix it rather than waiting. (The Circleback stall was a reverted `oauthClientRegistration:"dcr"` field — a 2-minute re-fix, not a human gate.)
- **When genuinely stuck on a human-only SELECTION/consent, PIVOT immediately** — pick up ALL tasks that do NOT require human selection, and keep shipping. Never emit serial one-line "holding" replies while non-gated work waits.
- **Use AI intelligence to select the best answer** — decide autonomously from evidence instead of deferring a resolvable choice to the human. "Which is best" → pick one and proceed.
- **Use Paperclip to ask the user questions ASYNC** — for a genuine owner decision, file it via Paperclip `ask_user_questions` (decision queue, `human_only` + `wake_assignee`) and KEEP WORKING; the loop never blocks on a pending question.

## The only true human residue

- Private-data consent and credentials the human alone holds (e.g. authorizing a 3rd party to read the owner's private meetings). Even then: do the fix on our side, file the ask in Paperclip, surface the one deep-link action once, and PIVOT to everything else — do not churn.

## Verify

- Did I try cua-browser/Browser MCP to self-serve before saying "gated"? Did I diagnose the real blocker (not just the surface symptom)? Did I pivot to non-gated tasks instead of holding? Did a genuine question go to Paperclip async rather than blocking the loop?

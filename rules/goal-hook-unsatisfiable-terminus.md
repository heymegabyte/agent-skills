---
name: "goal-hook-unsatisfiable-terminus"
priority: 3
description: Use when a goal repeatedly waits for operator-only access or authorization.
triggers:
  - "goal hook keeps firing"
  - "credential-blocked goal"
pack: "core"
---

# Goals waiting on access or approval

Use the active client's goal controls and current user instructions when progress depends on an external decision.

## Verify the dependency

- Compare every outstanding requirement with the current revision, runtime evidence and available authority. Preserve the original acceptance criteria.
- A timeout leaves state uncertain. Poll the existing handle or check the authoritative job before retrying.
- Distinguish missing credentials, permission, unavailable services and ordinary test failures. Try authorized alternatives and finish independent work.
- A long run, a difficult task or a repeated status question alone cannot establish a blocker.

## Handle an unresolved goal

- Follow the client's actual retry and blocked-state rules. Record each verified attempt, remaining effect and smallest safe unblock without secrets.
- Report meaningful changes and the verified checkpoint. Never generate unrelated work or repeat passing checks to keep a loop active.
- A user-requested pause or stop takes precedence. Stop new dispatch and account for any work already in flight.
- Never bypass hooks, silently narrow the goal or mark an unmet requirement complete. Confirm any state transition through the host.

## Authoring a goal

Specify observable completion criteria, protected actions and how to record unmet dependencies. Keep delivery and blocked states distinct.

## Reference incident (browse.company, 2026-12-15)

A `/goal` enumerated 6 outcomes for a lead-gen SaaS; 2 were credential/approval-gated (real multichannel sends needing Lob/Twilio/LinkedIn keys + CAN-SPAM/TCPA approval; `@theme.tools/*` npm-publish needing an admin-minted Nexus token). The agent shipped ~16 real non-gated rounds (WebGL-hero sizing fix, search response-key-mismatch fix, server-side Sentry, a11y/search/console/scroll-reveal E2E guards, MCP end-to-end verification, publish-readiness + a one-command publish script), then correctly hit the gated terminus — but the native Stop hook re-fired the identical two demands ~12× (each costing premium tokens) because they can't be satisfied without the operator's credentials. Lesson = this rule: recognize the gated terminus, state it once, hold; author goal conditions with a gated-escape so they terminate.

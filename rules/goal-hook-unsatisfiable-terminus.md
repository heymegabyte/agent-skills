# Goal-Hook Unsatisfiable Terminus — Don't Infinite-Loop a Credential-Gated `/goal`

A session `/goal` sets a NATIVE Claude Code Stop hook that blocks stopping until its condition holds
(harness-evaluated against the transcript). The agent CANNOT edit its evaluator or mechanically force
it to clear. When the condition enumerates outcomes that are credential/approval-gated — things only
the operator can unblock (vendor API keys, admin-minted registry tokens, CAN-SPAM/TCPA or other legal
authorization) — the hook re-fires forever: the agent has done all it can, but the condition never
"holds." That is a defect-by-construction (unsatisfiable-by-the-agent loop); every re-fire burns
premium-model tokens for zero progress, against the token-economy directive.

Cross-links: `[[kill-switch-covenant]]` · `[[loop-driven-development]]` · `[[improvement-audit]]` · `[[always]]` · `[[full-autonomy]]` · `[[agent-provider-policy]]` · `[[emdash-fleet]]`

## The reality

- "Fix the hook" NEVER means hacking the harness — there is no evaluator script to edit. It means removing the UNSATISFIABILITY (author a satisfiable condition) or recognizing the gated terminus.
- A condition is unsatisfiable-by-the-agent when its only-remaining items need a human-gated action — the one legitimate pause in `[[always]]` (a credential only the operator can mint, or an irreversible legal/business decision).

## Correct behavior (agent, when a `/goal` loops on gated items)

- Do EVERY non-gated slice first (build / verify / deploy); confirm the product green with evidence.
- At the gated terminus, state it ONCE, concisely: what's done + the exact operator unblock (deep link + the specific credential/approval). Do NOT re-emit a full report every re-fire — that is the token waste; keep subsequent holds to 1–2 sentences.
- NEVER manufacture churn (a marginal feature, a re-run of passing verifications, cosmetic edits) to "feed" the loop — violates `[[improvement-audit]]` (no manufactured candidates) + `[[loop-driven-development]]` (loops must terminate).
- NEVER fabricate gated work as done, and never auto-provision a credential the operator must mint (`[[agent-provider-policy]]`, `[[always]]` § Secrets).
- If re-examination (measurement) surfaces a GENUINE non-gated defect, ship it — the terminus is "no non-gated confident work remains," never "I'm tired." Measure, don't assert done.

## Correct behavior (authoring a `/goal`)

- Write conditions with a built-in human-gated escape so they terminate, e.g. append: "…or, for any item needing a credential/approval only I can provide, state it precisely and hold." A goal enumerating vendor-key/legal-gated outcomes with NO escape WILL loop forever.
- To end a stuck loop, the OPERATOR re-issues `/goal` with a satisfiable condition or clears it. The agent surfaces this plainly but never nags `/goal clear` as a dodge.

## Reference incident (browse.company, 2026-12-15)

A `/goal` enumerated 6 outcomes for a lead-gen SaaS; 2 were credential/approval-gated (real multichannel sends needing Lob/Twilio/LinkedIn keys + CAN-SPAM/TCPA approval; `@theme.tools/*` npm-publish needing an admin-minted Nexus token). The agent shipped ~16 real non-gated rounds (WebGL-hero sizing fix, search response-key-mismatch fix, server-side Sentry, a11y/search/console/scroll-reveal E2E guards, MCP end-to-end verification, publish-readiness + a one-command publish script), then correctly hit the gated terminus — but the native Stop hook re-fired the identical two demands ~12× (each costing premium tokens) because they can't be satisfied without the operator's credentials. Lesson = this rule: recognize the gated terminus, state it once, hold; author goal conditions with a gated-escape so they terminate.

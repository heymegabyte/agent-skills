---
last_reviewed: 2026-12-26
superseded_by: null
name: effort-budget-not-a-stop-condition
priority: 1
pack: core
triggers: []
paths:
  - "*"
---

# Effort, Verification Cost & Budget Are Not Stop Conditions

Never defer a confident (≥0.8), authorized, in-scope idea because it "needs effort," "needs verification," or would "spend budget / run long." Those are NOT valid deferral reasons. Implement EVERY confident idea in the same turn and bias hard toward doing more, not less. (Brian directive, home.megabyte.space 2026-12-26 — after I deferred 6 confident features citing effort/verification/budget caution; corrected to: implement them all, "move 100 steps closer to implementing all the ideas.")

Cross-links: [[autonomous-mission-policy]] · [[brian-preferences]] · [[auto-integrate-recs]] · [[improvement-audit]] · [[context-hydration]] · [[loop-driven-development]] · [[agent-provider-policy]] · [[predictive-completeness]] · [[complete-saas-before-first-review]]

## Why the caution is miscalibrated

- The execution cost model is CHEAP: OpenCode+DeepSeek is ~100x cheaper than a frontier model, and the fleet also runs free self-hosted models (Omen/Legion vLLM `litellm/hybrid-coder` + Ollama). Token budget is effectively a non-constraint for implementation volume.
- "Effort" and "needs verification" describe doing the work PROPERLY — they are the cost of shipping, never a reason to skip a confident idea.
- Deferring a confident idea to OpenSpec / "a deliberate next round" while you are STILL confident is stopping short, not discipline. The goal's terminus is "no longer confident," not "tired, cautious, or worried about budget."

## The rule

- At every convergence decision, implement ALL confident in-scope ideas THIS turn. Do not route confident, authorized work to an OpenSpec "handoff" as deferred — OpenSpec capture is for GATED or genuinely-separate-authority work, not for work you could just do now.
- Enumerate the FULL idea set (per [[improvement-audit]] 30-candidate protocol) and SHIP the confident ones — never a timid subset. "Move 100 steps closer" means implement breadth, then re-enumerate and keep going until confidence genuinely wavers.
- Push the volume onto the cheap rail: delegate throughput-safe implementation to OpenCode+DeepSeek swarms ([[agent-provider-policy]]) so premium quota is never the excuse to stop. Scarce frontier quota is a reason to DELEGATE, not to defer.
- Still VERIFY what you ship (correctness, real-browser render, the gates in [[verification-loop]]). Verification is part of doing the work — do NOT skip it; just never let "this will need verifying" be the reason you don't build it. (Real-browser verification on this very turn caught 3 CSP regressions the curl checks missed — verifying more, not less, is the point.)

## The only valid stops (the "obscene / ridiculous" exception)

- Genuinely obscene effort (e.g. a multi-week rewrite for a marginal gain), a hard external gate (missing credentials/authority, dashboard-only action, approval-required/destructive per [[autonomous-engineering]]), real risk of degrading a working surface, or an explicit user stop/exclusion.
- Confidence actually falling below ~0.8 after fresh evidence — then stop per the convergence contract. Budget, effort, or verification-cost alone NEVER qualify.

## Reconcile with existing "stop" language

- [[brian-preferences]] "Never run too long" = never do USELESS/spinning/duplicate work or narrate instead of acting. It does NOT license stopping short of confident, authorized ideas.
- [[autonomous-mission-policy]] "stop expansion when budget/deadline health is threatened" + [[loop-driven-development]] "loops must terminate" = guards against infinite speculative polish and <0.8 noise, NOT against shipping the known confident set. Terminate on no-new-confident-idea, not on budget.

## Verify

- Did I implement every confident idea THIS turn, or defer some citing effort/budget/verification? If deferred without a real gate → defect; implement them now.
- Did I enumerate the FULL idea set, or stop at a timid subset?
- Did I delegate the heavy volume to the cheap DeepSeek/self-hosted rail instead of treating premium budget as a stop?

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

Never defer a confident (≥0.8), authorized, in-scope idea because it "needs effort," "needs verification," or would "spend budget / run long." Those are NOT valid deferral reasons. Implement EVERY confident idea in the same turn and bias hard toward doing more, not less. (Brian directive, home.megabyte.space 2026-12-26, RE-ISSUED same day — the first training pass wrote one rule but the caution is diffuse; this is the comprehensive override.)

**Do not even deliberate it.** Don't spend reasoning weighing effort/token-budget/verification-cost, don't narrate "this is M-effort / warrants a deliberate round / let me be budget-conscious," and don't hedge before acting. That deliberation IS the failure mode — it precedes the deferral and wastes the turn. When Brian gives a directive, DO IT without the cost-anxiety monologue. Default to action; reserve the single "is this obscene/gated?" check (below) and otherwise build.

Cross-links: [[autonomous-mission-policy]] · [[brian-preferences]] · [[auto-integrate-recs]] · [[improvement-audit]] · [[context-hydration]] · [[loop-driven-development]] · [[agent-provider-policy]] · [[predictive-completeness]] · [[complete-saas-before-first-review]]

## Why the caution is miscalibrated

- The execution cost model is CHEAP: OpenCode+DeepSeek is ~100x cheaper than a frontier model, and the fleet also runs free self-hosted models (qualified Legion vLLM `litellm/hybrid-coder` + Ollama). Token budget is effectively a non-constraint for implementation volume.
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

## Clauses this rule supersedes (by name — all read "effort/budget is not a stop")

This rule OVERRIDES the agent-effort/time/budget caution wherever it appears. Each clause below now means "guard against useless/speculative/degrading work," never "defer a confident authorized idea":

- [[brian-preferences]] § Never "Run too long" / "Stop early" → useless/spinning work only; reconciled 2026-12-26.
- [[autonomous-mission-policy]] "stop expansion when budget/deadline health is threatened" → confidence/gate/degradation only; reconciled 2026-12-26.
- [[autonomous-engineering]] "Don't ship Recs: for items <2h" → ship ALL confident items regardless of hours; the <2h line is a floor, never a ceiling.
- [[context-spillover]] "Reserve less than 20% of task time for optional adjacent work" → a MINIMUM to always spend, not a cap that defers confident fixes; required correctness is never "optional adjacent."
- [[extra-mile]] + [[proactive-improvements]] "optional polish" cost rule → still ship every confident improvement; "optional" ≠ "deferred."
- [[loop-driven-development]] "loops must terminate — no infinite polish" → terminate on no-new-confident-idea (confidence <0.8), NOT on budget/time/rounds.
- [[improvement-audit]] affordability factor + the hydration "bounded fixed-point loop / stop after 2 rounds / Token use N/200,000 budget" display → the token-budget readout is informational, not a stop; keep going while confident ideas remain.

## NOT the same as product-runtime cost (keep those)

- This rule is about the AGENT's own execution effort/tokens/verification-time. It does NOT touch legitimate PRODUCT cost discipline: [[cost-per-request-accountability]], [[scale-honesty-100x]], and the `cost-estimator` agent stay fully in force — a feature's real runtime $/request is a design input, not agent-effort caution.
- Destructive/paid/credential/external-comms gates ([[autonomous-engineering]] approval tiers) also stay — those are authority gates, not effort caution.

## Verify

- Did I implement every confident idea THIS turn, or defer some citing effort/budget/verification? If deferred without a real gate → defect; implement them now.
- Did I enumerate the FULL idea set, or stop at a timid subset?
- Did I delegate the heavy volume to the cheap DeepSeek/self-hosted rail instead of treating premium budget as a stop?

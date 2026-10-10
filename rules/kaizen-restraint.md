---
name: "kaizen-restraint"
priority: 2
pack: "core"
triggers:
  - "abstract this"
  - "make it reusable"
  - "over-engineering"
  - "do we need this"
  - "refactor"
  - "add a layer"
  - "generic solution"
  - "future-proof"
paths:
  - "src/**"
  - "worker/**"
  - "apps/**"
---

# Kaizen Restraint (the counterweight)

Our doctrine stack pushes toward *more* — `[[extra-mile]]`, `[[gorgeous-by-default]]`, `[[god-tier-engineering]]`, maximalist enrichment. This is the governor: **when to stop, and when NOT to abstract.** Maximalism applies to the *product surface the user sees* (states, polish, AI-nativeness); restraint applies to the *code structure behind it*. Absorbed from NeoLabHQ/context-engineering-kit `kaizen`.

## Rule of Three + YAGNI

- **Abstract only when a pattern is proven across 3+ real cases.** Prefer duplication over the wrong abstraction — a bad abstraction costs more than repeated code.
- **YAGNI** — implement only the current requirement. No "just in case" params, no speculative config, no unused extension points. Delete speculation. Reinforces `[[inverted-abstraction-pyramid]]`.
- No generic module names (`utils`, `helpers`, `common`, `shared`) — name by domain or don't extract yet.

## 3-pass refinement (don't do all three at once)

1. **Make it work** — correct behavior, ugly is fine.
2. **Make it clear** — names, early returns, flatten nesting.
3. **Make it efficient** — only now, and only if a real hot path demands it.

Trying all three in one pass produces over-engineered first drafts. Pass 1 ships behind a flag; passes 2–3 are the `code-simplifier` loop.

## Poka-Yoke (mistake-proofing) — named layers for our Zod doctrine

Our Zod-everywhere / `[[contract-first-ai]]` rule, given crisp vocabulary and ordered:

1. **Type system** (compile time) — make invalid states *unrepresentable* (discriminated unions: no `shipped` without `trackingNumber`).
2. **Validation** (runtime, early) — Zod parse once at the boundary; safe everywhere inside.
3. **Guards** (preconditions) — assert invariants at function entry.
4. **Error boundaries** (graceful degradation) — contain failures, don't crash the surface.

Two load-bearing lines: **"Validate once at the boundary, safe everywhere else."** and **"Fail at startup, not in production"** (config/secret checks at boot).

## When this rule yields

- First-time-excellence of the *user-facing surface* still wins — restraint is about internal structure, never about shipping a skeleton. A complete empty/loading/error/success arc is not "over-engineering."

## See

- `[[inverted-abstraction-pyramid]]` (don't over-abstract) · `[[contract-first-ai]]` (Zod boundaries = Poka-Yoke) · `[[extra-mile]]` / `[[gorgeous-by-default]]` (the maximalist side this balances) · `[[state-is-the-enemy]]`.
- Source: [NeoLabHQ/context-engineering-kit `kaizen`](https://github.com/NeoLabHQ/context-engineering-kit).

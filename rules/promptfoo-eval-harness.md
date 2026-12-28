---
name: promptfoo-eval-harness
description: "Use when building or changing any AI/LLM/prompt/agent/tool-output surface — promptfoo is the estate eval harness (pre-ship correctness), paired with Langfuse (production traces). Wire it into verification; keep an eval-regression history so a prompt/skill that regresses blocks."
last_reviewed: 2026-12-26
priority: 2
pack: core
triggers:
  - "promptfoo"
  - "eval harness"
  - "prompt eval"
  - "llm eval"
  - "eval regression"
  - "model eval"
paths: ["*"]
---

# promptfoo — the Eval Harness (paired with Langfuse)

Two complementary rails for every AI surface: **promptfoo = pre-ship eval evidence** (does the prompt/agent/tool produce the right output on a fixed case set?), **Langfuse = production runtime traces** (what did it actually do live?). promptfoo answers "is it correct before we ship"; Langfuse answers "what happened after." Use both; never conflate them ([[production-observability-default-on]], [[total-convergence-and-openspec-handoff]] § 5).

## Where promptfoo plugs in (anywhere AI output is consumed)

- Any prompt, agent, tool/function-call, classifier, extractor, RAG answerer, LLM-judge, or structured-output boundary ([[contract-first-ai]], [[zod-everywhere]]). If an LLM output is consumed, it needs an eval set.
- Author eval cases as config (`.promptfoo/` or `promptfooconfig.yaml`): inputs + assertions (exact/contains/regex/`is-json`/schema/`llm-rubric`) + `redteam` for injection/jailbreak on credentialed surfaces ([[ai-agent-security]]).
- Run in the local/independent gate (never GitHub Actions by default — [[github-actions-manual-only]]): `npx promptfoo eval` on changed AI surfaces; block on assertion failure.

## Eval-gated self-improvement (the regression DB)

- Keep eval RESULTS history (append-only JSONL or a small store), not just pass/fail. A prompt/skill change that regresses a previously-passing case BLOCKS — this is how "every bug → a rule" becomes "every AI behavior → a guarded eval" ([[determinism-ratchet]], [[audit-arc-maturity-ladder]]).
- A fixed bad AI output becomes a new eval case the same turn ([[semgrep-continuous-custom-rules]] is the SAST analog; this is the AI-output analog).
- Store eval-run summaries in agent memory under the project `run_id` ([[agent-durable-memory-mem0]]) so regressions are visible across sessions.

## Keyless / cheap

- Point promptfoo's provider at the LiteLLM gateway (DeepSeek / self-hosted) for graders + targets so eval runs don't burn paid keys ([[agent-provider-policy]]). Local `llm-rubric` graders via the same rail.
- Reuse through theme.tools: the shared eval config + grader rubrics live in `@theme.tools/testing`, consumers supply cases ([[theme-tools-first-storage]]).

## Langfuse (ensure it's wired, every AI call)

- Every AI/LLM/agent call traces to Langfuse via the bounded `2500ms` fail-open wrapper (`bin/lib/langfuse-safe.ts`) — outages never block execution ([[total-convergence-and-openspec-handoff]] § 5).
- promptfoo eval runs ALSO emit to Langfuse (tag `eval`) so pre-ship and production evidence share one trace fabric + correlation id. Never put secrets/full prompts in spans.

## Verify

- Does every changed AI surface have a promptfoo case set that FAILS on the real bad output (negative control) and passes on the fix? An eval that can't fail is worthless ([[audit-arc-maturity-ladder]]).
- Do eval runs + production calls both appear in Langfuse under a shared correlation id? If only one rail is wired, it's half-integrated.

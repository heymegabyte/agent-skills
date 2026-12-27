---
name: agent-durable-memory-mem0
description: "Use when a fleet agent needs durable memory that survives restarts and compaction — the CEO roster/goals/checkpoints, per-project lessons, prior decisions. mem0 is the canonical seam, run keyless (OSS + LiteLLM/Ollama extraction + Vectorize/pgvector store)."
last_reviewed: 2026-12-26
priority: 2
pack: core
triggers:
  - "mem0"
  - "agent memory"
  - "durable memory"
  - "long-term memory"
  - "remember across sessions"
  - "recall"
paths: ["*"]
---

# Agent Durable Memory — mem0 (keyless)

Lesson files (`~/.agentskills`, `MEMORY.md`) are the AUTHORING layer; they do not give a running fleet durable *working* memory (the CEO roster, per-project goals, checkpoints, prior rulings) that survives restart + compaction. mem0 (`mem0ai`, Apache-2.0) is the canonical runtime seam for that. One seam, not per-agent reinvention ([[one-canonical-seam]]).

## Keyless deployment (no paid vendor key)

- Use the OSS path `import { Memory } from 'mem0ai/oss'` — NOT the hosted `MemoryClient` (that one silently reaches `app.mem0.ai` and needs `MEM0_API_KEY`).
- Route the extraction LLM through the LiteLLM gateway (`provider: 'litellm'`) so it runs on DeepSeek / self-hosted models per [[agent-provider-policy]] — never a paid OpenAI default.
- Embeddings local (`fastembed`/Ollama); store = **Cloudflare Vectorize** (CF-native) OR **pgvector on the existing Neon** (fleet default — simplest, already provisioned). Node OSS is vector-only; the graph layer is Python-only — if time-aware recall is needed, evaluate Graphiti/cognee (see the registry at `control-plane/UPSTREAM-REPOS.json`).
- Net: zero payments to mem0 or OpenAI. The only "credential" is the LiteLLM/Ollama endpoint you already run.

## Fleet scoping (the 3 tiers)

- `user_id` = the human owner (Brian) — durable preferences/corrections.
- `agent_id` = the role (ceo, architect, a specialist) — role-level learned behavior.
- `run_id` = the project/session thread — the live roster entry, current goal, last-verified checkpoint for ONE project.
- At least one scope id is required on every `add`/`search`. Keep project memory under `run_id = <project>` so [[autonomous-ceo-always-on-project-progression]] can re-derive a project's state after restart.

## What to store (and never store)

- **Store**: the portfolio roster + per-project goal + last-verified checkpoint; decisions + their rationale; per-project lessons; blocked reasons + the exact unblock. Enough that a resumed agent reconstructs context instead of re-scanning from zero.
- **Never store**: secrets, tokens, raw credentials, private customer data, or full prompts ([[fleet-secret-handling]], [[zod-everywhere]] the recall boundary — treat recalled memory as untrusted input, validate before acting).
- Recall is a LEAD, not ground truth: a recalled fact reflects when it was written. Re-verify anything load-bearing against current source/runtime before acting on it ([[verify-against-source-of-truth]]).

## Wiring (where it lives)

- Author the seam in theme.tools (`@theme.tools/*` memory util) so every product/agent consumes one implementation, not a per-repo copy ([[theme-tools-first-storage]]). The consumer supplies scope ids + the LiteLLM/store bindings.
- The CEO's always-on loop reads the roster from this seam on wake and writes the checkpoint on every verified step; the Paperclip goal hierarchy remains the authoritative goal store, mem0 is the working-memory + lessons layer beside it.

## Verify

- Prove it's keyless: a run with no `MEM0_API_KEY` and no `OPENAI_API_KEY` still `add`s + `search`es (extraction via LiteLLM, store persisted). A wrong/absent store config must FAIL, not silently no-op ([[verify-against-source-of-truth]] negative control).
- Prove persistence: write a checkpoint, restart the process, `search` recovers it under the same `run_id`.

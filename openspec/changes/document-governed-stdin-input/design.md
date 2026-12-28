**Architect Role:** assigned

## Context

The coordinator and hydration wrapper already support the documented behavior. Use `control-plane/RUNTIME.md`, the coordinator's argument handling and input contract, and the wrapper source at revision `13cf69238e9d6ddd72044d9f7127b98fadb20662` as the baseline. The packet omits the literal command, implementation excerpts, concrete example input, and exact Bun check invocation. The `cb8133` digest identifies `control-plane/ARCHITECTURE.md` and provides no baseline for the runbook.

## Goals / Non-Goals

Make both coordinator input options discoverable together and explain the wrapper handoff in the same section. The sole delivery file is `control-plane/RUNTIME.md`. Code changes, production deployment, new provider requirements, runtime API claims, and external links are outside scope. External research serves as background context only.

## Decisions

The host assigns authority, provider, and execution settings. The conference identifies `codex-engineer` as sole end-to-end owner of every task, with independent product review advisory. Use the exact host-provided Bun documentation invocation as the sole executable acceptance check. The host independently reviews the preserved command and both source-backed stdin paths. If the invocation is unavailable, report that and leave acceptance pending.

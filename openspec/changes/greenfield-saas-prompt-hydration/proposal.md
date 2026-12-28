# Proposal: Hydrate Short Product Prompts into Verified Greenfield SaaS Delivery

**Architect:** codex

**Architect Role:** assigned

## Why

The current one-line SaaS guidance describes a fixed eleven-agent sequence but does not provide a portable, typed context artifact, recursive product-research inventory, workflow-resolution OpenSpec trace, or deterministic adapter contract. As a result, a request such as `clone Notion` can route as a website clone, lose the original request, or begin implementation before the expected product behavior is decision-complete.

## What Changes

- Add a zero-dependency TypeScript prompt hydrator that discovers live repository context, preserves verbatim input, separates explicit requirements, inferred requirements and research evidence, redacts secrets, and emits JSON, readable brief and explain output.
- Add a greenfield SaaS cascade that expands a reference-product brief into recursively linked research prompts, a deduplicated capability/workflow inventory, workflow-resolution OpenSpec artifacts, implementation/test traces, gap review and browser-verification gates.
- Route ordinary product-clone requests such as `clone Notion` through this cascade while preserving focused bug-fix and explicitly narrow prototype routes.
- Update canonical skills/rules first, then regenerate supported Codex/agentskills adapters; retain an explicit CLI for hosts without prompt hooks.
- Prove behavior with deterministic `clone Notion` and narrow bug-fix fixtures, including recursive discoveries and a missed-workflow gap review.

## Scope Boundaries

The workflow may infer ordinary supporting SaaS behavior, but does not authorize paid services, credentials, destructive actions, production mutation, reference-product trademark copying, or behavior unsupported by evidence. The fixture proves orchestration artifacts, not a deployed Notion clone or live reference-product access.

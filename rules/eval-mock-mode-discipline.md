---
name: eval-mock-mode-discipline
description: Use when adding MCP golden tests or checking what a mock provider response can prove.
pack: "ai"
priority: 2
triggers:
  - "eval"
  - "mock"
  - "golden test"
  - "mcp eval"
paths:
  - "rules/eval-mock-mode-discipline.md"
last_reviewed: 2026-12-14
superseded_by: null
---

# Eval Mock-Mode Discipline

## When to use mock vs. live

- From a source checkout with Node 24, install locked dependencies with `npm ci --ignore-scripts`.
- Run `npm run test:mcp-golden` for GitHub, OpenAI, Resend, Square and Twilio. No provider key is required.
- Run `npm run check:mcp-catalog` for build metadata, tool discovery and request checks.
- For the local gateway, run `npm ci --ignore-scripts --prefix mcp-servers/skills-gateway-mcp/mcp-server` once.
- Run `npm run test:gateway-golden` to build the gateway and exercise its real stdio transport.
- Verify live provider behavior separately with explicit authorization and isolated test data. Never replay these fixtures against provider endpoints.

## Check routing separately

- Use `python3 bin/eval-skill-router.py` with PyYAML installed to verify prompt selection. The mock evaluation case should trigger this rule.
- The router does not execute the provider handler. Run the matching golden suite before claiming request or response coverage.

## Adding a case

- Edit the provider JSON under `mcp-servers/<provider>-mcp/evals/`. Keep the Resend example in `template/evals/mcp-evals/` identical.
- Use a unique ID. Check the advertised surface with `__meta_list_tools` before evaluating calls.
- Supply synthetic input, expected request method, URL and body, and a mock response with HTTP status and JSON body.
- Use `exact-match-keys` for representative fields or `exact-match-keys+id-pattern-regex` for generated IDs.
- Use `schema-valid` with the supported schema subset. Require fields and set minimum array sizes where an empty list cannot exercise the case.
- Use `error-shape` for HTTP errors. Require the error flag and distinctive message text. Check a provider code when available.
- Add new providers to the explicit test list and review their generated source before executing it.

## Evidence limits

- The handler test replaces fetch and records one request per call. A missing fixture fails the test. There is no live fallback.
- Node VM contexts are for trusted repository code only. They do not isolate untrusted programs.
- A passing fixture proves local serialization and result handling. Record live service and model availability separately.

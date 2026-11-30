# Qualify explicit OpenClaw OpenCode routing for RTK

## Problem and evidence

Production run `rtk-route-45e8e69dde2e` accepted an explicit OpenCode override, then selected Claude DeepSeek. The JavaScript backend removes OpenCode from the candidate sequence when a system prompt file is present. In the branch that builds an OpenCode command, the balanced policy also skips LiteLLM credential resolution for the explicit `opencode` alias. The Python routing fixtures exercise a different implementation and cannot establish JavaScript parity.

## Scope and acceptance

This is a high priority coverage gap for explicitly selected OpenCode gateway runs. Qualify a route that honors the explicit selection with its existing scoped LiteLLM credential and carries the system prompt through the standard prompt transport. Preserve routing for scheduled requests that select other models and preserve the configured fallback order after the explicit attempt. Verify the JavaScript entry point with an isolated launcher fixture covering system prompt transport, an absent credential, and one completed RTK receipt. Then verify a bounded gateway run with a unique run ID, actual OpenCode runtime, correct model, exact original command, and matching receipt counters. A provider fallback must remain visible in the receipt.

## Dependencies

The production gateway has an initial LiteLLM environment variable. Child credential propagation and provider validity remain unverified. Production activation needs the existing guarded runtime bundle procedure and rollback checks.

The JavaScript and TypeScript sources now put explicit OpenCode first before the existing fallback order and resolve its LiteLLM credential in balanced mode. The existing circuit-breaker and attempt cap still apply. The JavaScript process fixture verifies that OpenCode receives the configured Pro model and the system prompt through stdin, and that the compute record names OpenCode as the actual runtime. The change has not been activated on the gateway.

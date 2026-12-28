## Context

Sixteen handlers use one text block for HTTP failures. Hardened PostHog returns two reviewed public messages. Other reviewed handlers return status and code.

## Goals / Non-Goals

Protect the existing response contract for these handlers. Leave general MCP metadata support, production servers and live rate limits unchanged.

## Decisions

- Check result and block keys before parsing text. Reject synthetic upstream markers anywhere in serialized output, including duplicate JSON keys that a parser discards.
- Check read failure coverage separately from generic suite counts. Keep provider-specific routes and messages in fixtures.

## Risks / Trade-offs

A provider adding reviewed metadata must update the local contract tests. Offline simulations cannot confirm live service behavior.

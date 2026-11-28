# Resolve frontend stack routing

## Why

The stack selector sent large dashboards and apps to Angular and Spartan UI, while AGENTS.md, CONVENTIONS.md, and the frontend mandate require React, Vite, and ui.theme.tools for those same surfaces. The frontend rule itself also contained an Angular selection section and a shadcn component prescription.

## What Changes

Route scope and scale decisions to the canonical frontend rule. Use application size to choose architecture within the supported stack. Remove the contradictory prescriptions from the live frontend rule and direct references. Keep Angular reference material scoped to existing Angular maintenance.

## Priority and dependencies

High priority because stack selection precedes implementation. Depends on the existing unified stack mandate.

## Acceptance

The selector, frontend rule, code-style rule, and supervisor index agree on the stack for both sites and dashboards. Historical Angular guidance stays available for maintenance. Existing policy and skill routing tests pass.

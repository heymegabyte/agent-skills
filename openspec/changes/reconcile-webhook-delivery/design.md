## Context

A pending receipt without a recoverable work item loses events after Worker cancellation. A provider delivery ID alone cannot guarantee exactly one business effect.

## Decisions

Use one D1 inbox row for both receipt and bounded work. A consumer claims a lease with a conditional update and reconciles ambiguous external results. Preserve raw input for provider verification, then retain only minimized validated work. Keep synchronous callbacks separate.

## Risks

SQLite checks establish SQL behavior only. A consumer still needs provider fixtures, deployment-specific binding tests, operational limits and a recovery exercise.

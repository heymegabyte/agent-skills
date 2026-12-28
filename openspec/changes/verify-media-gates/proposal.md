# Reconcile media acquisition and release checks

## Why

The acquisition guide can publish a gradient after exhaustion while the release guide blocks the same slot. Both prescribe unsupported validators, unconditional generation and copying of provider imagery.

## What Changes

- Align source order, cost limits, evidence, publication rights and deployment checks in both guides.
- Replace the incomplete download plugin with an acquisition and readback procedure.
- Test the handoff with offline fixtures and verify local references.

## Impact

Only the media and site generation guides and their regression tests change. No provider call, deployment, package change or new validator is required.

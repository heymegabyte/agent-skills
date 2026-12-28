# Reconcile recorded CI outcomes

## Context

The schema accepts unsuccessful outcomes so operators can record them. The reconciliation loop already checks the identity of the remote commit.

## Decisions

- Evaluate CI only after the integrated commit matches the observed remote revision.
- Accept only pass and explicit non-applicability. Leave other evidence intact for later reconciliation.
- Keep the CLI offline. The caller remains responsible for confirming which checks apply and recording fresh evidence.

## Risks

Incorrectly declaring checks inapplicable can still misrepresent delivery. Preserve the recorded outcome for review.

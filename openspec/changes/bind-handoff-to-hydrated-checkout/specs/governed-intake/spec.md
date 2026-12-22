## Purpose

Validate incoming research requests before loading host adapters and keep rejected input out of diagnostics.

## ADDED Requirements

### Requirement: Bind handoff to the validated checkout

The wrapper SHALL compare the canonical request checkout with the checkout in the validated hydration result before starting the coordinator.

#### Scenario: Descendant working directory

- **WHEN** the caller operates in a subdirectory and supplies the matching prompt and enclosing hydrated checkout
- **THEN** forward the validated snapshot to the trusted coordinator

#### Scenario: A different checkout is requested

- **WHEN** the pipeline targets the subdirectory instead of the enclosing hydrated checkout
- **THEN** reject the mismatch without loading the host adapter

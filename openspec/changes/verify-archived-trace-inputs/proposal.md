# Verify inputs to historical delivery reports

## Why

The operational workflow compiler uses a fixed historical source revision but reads task definitions and evidence from mutable files. A changed receipt can become a passing historical observation.

## What Changes

- Compare each consumed operational workflow input to its recorded archive bytes before using it.
- Preserve the archived ledger and existing test source revisions.
- Exercise altered evidence, specifications and checklists in an isolated Git checkout.

## Impact

The historical replay requires local Git objects for the archive and the original verification sources. It does not change the live delivery compiler.

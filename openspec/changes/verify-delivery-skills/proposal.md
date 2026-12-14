# Verify delivery instructions

## Why

The build loop deploys before commit while the release rule requires the tested commit.
Two deployment guides assume universal automatic rollback and object versioning.
The quality guides mix deterministic fixtures with production checks and the shared INP threshold rejects healthy measurements.
These are high priority because following the instructions can promote the wrong build, overwrite customer data or report false success.

## What Changes

- Correct the build, quality, release, performance and platform skill entries and the shared Core Web Vitals section.
- Retain routing and submodule discovery, require explicit recovery authority and validate the handoff with offline tests.
- Use the existing mirror generator and package checks at integration. No site, database, account or deployment operation is needed.

## Acceptance

A reader can identify the tested revision, isolate release evidence, distinguish code from data recovery and measure performance consistently.

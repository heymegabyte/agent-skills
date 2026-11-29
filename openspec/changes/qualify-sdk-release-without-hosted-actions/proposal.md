# Qualify the private SDK release without hosted Actions

## Why

The hosted rehearsal failed twice before a runner started. The package repository already supplies a local qualification harness, a private bundle materializer, and the Nexus publishing implementation. Make these an explicit release path so GitHub Actions billing does not gate Nexus delivery.

## What Changes

Record the local qualification, bundle rehearsal, immutable Nexus publication, read-back, and consumer gates. Retain the existing Git source remote and provenance identities. Keep authenticated registry access and exact artifact verification mandatory.

## Priority and dependencies

High priority. Uses the existing pinned Node and pnpm versions, local qualification, and an authorized Nexus publication credential.

## Acceptance

The local path uses the same release implementation and runs without a GitHub Actions job. Each approved publish verifies the exact bundle in Nexus, then checks the intended consumer against the published artifact.

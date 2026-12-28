# Verify historical prompt hydration across records

## Why

The catalog checks selected manifests and the capability matrix separately. A substituted wrapper, mismatched runtime handoff or unsupported live claim could still contradict the underlying installation.

## What Changes

- Cross-check the archived installation, provider execution and capability observations.
- Compare original policy, wrapper, hook and entrypoint declarations against the recorded Git tree.
- Include the four historical evidence suites in the catalog gate.

## Impact

This change affects offline verification only. Archived records remain unchanged. Strict history checks require the cited local Git objects.

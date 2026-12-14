# Verify the web manifest against the shipped profile

## Why

The former example listed two screenshots where the validator requires three, reused general artwork for masking and cleared every cache during service worker activation.

## What changes

Use a single root manifest, distinct screenshots and icon roles, and release-specific verification. Route offline behavior to the service worker guide.

## Impact

The guide and local fixture tests exercise the current static checker and the published manifest contract without a live deployment.

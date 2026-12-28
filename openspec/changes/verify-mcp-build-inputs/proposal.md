## Why

The shared build planner treats a missing authoritative PostHog lock like an intentionally unlocked generated server. The Resend comparison reads linked outputs as ordinary files. A matching byte stream can therefore conceal a missing build artifact.

## What Changes

- Require both generated reference locks, check explicit identities and reject links at the manifest and lock paths.
- Require regular outputs in both Resend distributions before comparing bytes.
- Identify historical evidence by revision and supply current verification commands.

## Impact

The change affects local verification and its evidence. It preserves handler behavior, all three dependency graphs and the existing command options.

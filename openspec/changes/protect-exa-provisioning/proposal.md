# Protect Exa provisioning

## Why

- The helper passes keys in curl and Infisical arguments. An unknown option is ignored and a failed Worker deployment triggers another attempt under different credentials.
- Failed secret reads can supply partial output. A failed broker write still reports success. A successful search cannot establish a remaining balance.

## What Changes

- Validate arguments and the target before access. Preserve the separate broker environment and add explicit Worker environment and login selection.
- Transfer keys over stdin, guard tracing and handle partial writes and readback failures.
- Use fixtures for all provider checks. The project operator remains responsible for approved deployment and product rollout policy.

## Impact

- High priority for a deployment helper. Require an explicit command, a Worker config in the target directory and an installed Wrangler for writes.
- No provider accounts, billing settings or real secrets are changed during verification.

- Apply the same transport and readback checks to shared OAuth credentials. The installed CLI sent a literal path during a synthetic loopback test.

# Release verification fixtures

## Controlled registry

Run `npm run check:release-probe` at the root of a full Git checkout. This suite uses a loopback registry, a fresh temporary consumer and a private offline npm cache. No registry publication is performed.

The test serves the checked-in archive created with `npm pack ./probe --ignore-scripts` inside `controlled-registry`. The verifier compares the downloaded SHA-512 with the archive, registry record, scenario and consumer lock. It installs those bytes, checks the installed files against the local probe and verifies the imported function's result.

Both registry reads require HTTP 200. The verifier limits streamed metadata to 64 KiB of valid UTF-8 and requires the exact archive length, including for chunked responses.

The private consumer must be named `prompt-hydration-controlled-consumer` and declare `node verify.mjs`. The verifier checks and copies the same bytes. After reviewing any intentional script change, run `openssl dgst -sha512 -binary controlled-registry/consumer/verify.mjs | openssl base64 -A` from this directory. Update the base64 portion of `verificationIntegrity` in `bin/theme-tools-release-chain.ts` and rerun the suite.

Keep the scenario at version `1.0.0` with all eight evidence stages exactly once. The source is `heymegabyte/theme.tools` and the recipient is `heymegabyte/prompt-hydration-consumer`. The verifier checks these identities and the synthetic revisions against the fixture contract.

Use each CLI flag once. With `--evidence-level source-only`, a valid source produces a blocked receipt and exit code 1 without a registry request. Invalid CLI options exit with code 2.

The source and consumer commit IDs are synthetic. A closed run proves the fixture behavior only. To change the probe, rebuild its archive, update the three integrity pins, and rerun the positive and negative cases.

## Historical SDK 1.0.4

In `nexus-consumer`, run `npm ci --ignore-scripts --no-audit --no-fund` and then `node verify.mjs`.
The npm archive excludes project `.npmrc` files. When replaying an unpacked archive, pass `--legacy-peer-deps` explicitly and use your configured scoped registry.
This fixture needs access to the scoped registry or a populated cache. Use `--offline` for a cached replay.

The archived lockfile records 230 packages. The local `.npmrc` preserves that tree with [npm's peer resolution setting](https://docs.npmjs.com/cli/v11/commands/npm-ci/). Default peer resolution adds packages absent from this historical lock. The setting belongs only to this fixture. A successful replay verifies the pinned SDK behavior without asserting compatibility with newly resolved peers.

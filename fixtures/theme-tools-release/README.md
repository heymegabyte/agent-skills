# Release verification fixtures

## Controlled registry

Run `npm run check:release-probe` at the root of a full Git checkout. This suite uses a loopback registry, a fresh temporary consumer and a private offline npm cache. No registry publication is performed.

The test serves the checked-in archive created with `npm pack ./probe --ignore-scripts` inside `controlled-registry`. The verifier compares the downloaded SHA-512 with the archive, registry record, scenario and consumer lock. It installs those bytes, checks the installed files against the local probe and verifies the imported function's result.

The source and consumer commit IDs are synthetic. A closed run proves the fixture behavior only. To change the probe, rebuild its archive, update the three integrity pins, and rerun the positive and negative cases.

## Historical SDK 1.0.4

In `nexus-consumer`, run `npm ci --ignore-scripts --no-audit --no-fund` and then `node verify.mjs`.
The npm archive excludes project `.npmrc` files. When replaying an unpacked archive, pass `--legacy-peer-deps` explicitly and use your configured scoped registry.
This fixture needs access to the scoped registry or a populated cache. Use `--offline` for a cached replay.

The archived lockfile records 230 packages. The local `.npmrc` preserves that tree with [npm's peer resolution setting](https://docs.npmjs.com/cli/v11/commands/npm-ci/). Default peer resolution adds packages absent from this historical lock. The setting belongs only to this fixture. A successful replay verifies the pinned SDK behavior without asserting compatibility with newly resolved peers.

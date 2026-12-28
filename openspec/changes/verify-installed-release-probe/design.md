# Controlled registry evidence

- One implementation owner maintains the verifier, package, fixtures and tests. Independent inspection reproduced the false positive and identified the archived Nexus digest that must stay unchanged.
- Compare metadata and the [lockfile entry](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/) with the local [npm pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/) artifact. Verify [SHA-512](https://nodejs.org/api/crypto.html#cryptocreatehashalgorithm-options) before use. Keep the registry on loopback and the consumer in a disposable directory.
- Install the observed tarball with [npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci/) in [offline mode](https://docs.npmjs.com/cli/v11/using-npm/config/#offline), with scripts disabled and a fresh cache. Compare the installed files with reviewed fixture source. Require a typed JSON result from importing the package.
- Preserve the historical ledger and existing blocked receipt. Verify the ledger by regenerating it from its integrated Git revision. Fixture commit IDs are simulated and never prove an external release.

## Section review

### package.json

- Lines 229–231. Include both referenced documents in the explicit [npm files list](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files). The earlier archive included neither.

### bin/check-package-closure.mjs

- Lines 87–93. Require the nine validation assets in [npm pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/) output. Missing files must fail the existing manifest comparison.
- Lines 134–139. Compare the unpacked files using [byte equality](https://nodejs.org/api/buffer.html#bufequalsotherbuffer). Use a temporary destination for [local installation](https://docs.npmjs.com/cli/v11/commands/npm-install/). This does not publish a release.

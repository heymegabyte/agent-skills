# Check dependencies before compiling

- A single owner validates lock data, implements the build runner and verifies the outputs. The generated packages have identical manifests except for their names. Keep the two authoritative lockfiles equivalent and check this invariant before sharing an installation.
- Require [npm lockfile v3](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/) and compare root manifests, versions, SHA-512 integrity and resolved sources. Verify the installed graph with [npm ls](https://docs.npmjs.com/cli/v11/commands/npm-ls/). Account for platform-specific optional packages.
- Compile the checked-in TypeScript with the local compiler in a clean [temporary directory](https://nodejs.org/api/fs.html#fsmkdtempsyncprefix-options). Compare tracked Resend output before cleanup. Do not run provider modules or publish any package.

## Reference inputs

The generated graph uses the Resend lock and compares it with the hardened PostHog lock after normalizing the two root names. ProjectSites and the skills gateway each use an independent lock. The [input checks](../verify-mcp-build-inputs/design.md) describe how missing records and linked files affect verification.

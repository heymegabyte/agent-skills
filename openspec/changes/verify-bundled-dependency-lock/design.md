# Verify the bundled runtime before installation

- A successful CLI smoke test can miss a substituted package or a missing transitive dependency. Check the extracted archive before installing it.
- This repository uses registry packages, npm lockfile v3 and exact direct versions. Follow required dependencies only. Revisit resolution before introducing links, optional or peer edges.
- The release check compares paths and manifest fields. It does not independently authenticate tarballs or compare every byte against a fresh installation.

## Verification

- Node 24.24.0 and npm 11.21.3 installed all 16 dependencies with scripts disabled. The first offline attempt missed Zod. After an online install the offline retry passed.
- Compared versions, integrity, licenses, dependencies and engine metadata through the configured registry. Public registry access was unavailable for independent confirmation.
- All 851 bundled files matched the clean install byte for byte. A substituted parser version, missing xmlchars manifest and extra Zod package each failed verification.
- Restoring the archive yielded 15 runtime packages. The lock and pins remain unchanged. No package was published.
- All 18 focused tests and 27 lint checks passed. The catalog reported 1,809 passing tests and two skips.

## Section review

### package-lock.json

- Lines 1–9. Check the root identity and lock format. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/).
- Lines 10–20. Preserve the eight bundle roots and license. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
- Lines 21–30. Keep exact runtime pins reproducible. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-ci/).
- Lines 31–36. Compare CLI mappings. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
- Lines 37–40. Keep Zod development-only. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
- Lines 41–49. Verified helper-string-parser 7.29.17 metadata. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-view/).
- Lines 50–58. Verified helper-validator-identifier 7.29.17 metadata. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-view/).
- Lines 59–73. Keep parser 7.29.7 and its types dependency. [babeljs.io](https://babeljs.io/docs/babel-parser).
- Lines 74–86. Follow both Babel types helpers. [babeljs.io](https://babeljs.io/docs/babel-types).
- Lines 87–99. Resolve both CSS tree data and source maps. [github.com](https://github.com/csstree/csstree).
- Lines 100–108. Verified Culori 4.0.2. [culorijs.org](https://culorijs.org/).
- Lines 109–120. Preserve the entities Node engine floor. [github.com](https://github.com/fb55/entities).
- Lines 121–126. Verified jsonc-parser 3.3.1. [github.com](https://github.com/microsoft/node-jsonc-parser).
- Lines 127–132. Retain the CC0-1.0 license for mdn-data. [github.com](https://github.com/mdn/data).
- Lines 133–144. Follow parse5 to entities. [parse5.js.org](https://parse5.js.org/).
- Lines 145–153. Verified pngjs 7.0.0. [github.com](https://github.com/pngjs/pngjs).
- Lines 154–165. Follow saxes to xmlchars. [github.com](https://github.com/lddubeau/saxes).
- Lines 166–177. Verified smol-toml 1.9.1. [github.com](https://github.com/squirrelchat/smol-toml).
- Lines 178–186. Verified source-map-js 1.3.0. [github.com](https://github.com/7rulnik/source-map-js).
- Lines 187–192. Treat an empty xmlchars dependency map as absent. [github.com](https://github.com/lddubeau/xmlchars).
- Lines 193–203. Verified Zod 3.25.76 and excluded it from the archive. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-view/).

### bin/check-package-closure.mjs

- Lines 1–13. Load the verifier alongside the archive checks. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 251–258. Validate packed dependencies before installing the CLI. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-pack/).

### bin/lib/package-inventory.mjs

- Lines 1–1. Use strict structural equality. [nodejs.org](https://nodejs.org/api/util.html).
- Lines 176–187. Resolve the nearest installed dependency. [nodejs.org](https://nodejs.org/api/modules.html).
- Lines 188–215. Compare root declarations and direct versions. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/).
- Lines 216–234. Follow required bundle edges once per path. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
- Lines 235–244. Identify package directories by complete path segments. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/folders/).
- Lines 245–258. Require regular manifests and compare metadata. [nodejs.org](https://nodejs.org/api/fs.html).

### tests/package-registry.test.mjs

- Lines 1–16. Keep registry selection portable. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/using-npm/config/).
- Lines 17–56. Isolate fixture manifests. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 57–68. Test identity and edge drift. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/).
- Lines 69–88. Reject missing and extra members. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 89–113. Reject inconsistent flags and pins. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/).
- Lines 114–123. Prefer nested packages. [nodejs.org](https://nodejs.org/api/modules.html).
- Lines 124–143. Cover hoisting and cycles. [nodejs.org](https://nodejs.org/api/modules.html).
- Lines 144–156. Distinguish directory aliases and metadata changes. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/folders/).

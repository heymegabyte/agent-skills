# Review a release against its actual history

The draft uses records from a specific range, keeps full commit IDs and handles the repository’s emoji prefix from `templates/lint-stack/commitlint.config.cjs`. Unknown subjects prevent a version suggestion. The draft remains subject to compatibility review.

The Theme Tools commands were checked against the local producer’s `package.json`, `packages/testing/package.json` and `scripts/pack-release-tarballs.mjs`. Check availability for the qualified tool version.

## Section research

### 08-deploy-and-runtime-verification/changelog-and-releases.md

- Lines 1–15. Identify the shipped baseline by release line and tag. [releases](https://docs.github.com/en/rest/releases/releases), [tags](https://docs.github.com/en/rest/git/tags), [range](https://git-scm.com/docs/gitrevisions).
- Lines 16–27. Validate the commit, ancestry and complete reachability range. Use full IDs and raw messages. [rev](https://git-scm.com/docs/git-rev-parse), [ancestor](https://git-scm.com/docs/git-merge-base), [log](https://git-scm.com/docs/git-log), [format](https://git-scm.com/docs/pretty-formats).
- Lines 28–44. Support historical and scoped project headers, validating stable version input. [commits](https://www.conventionalcommits.org/en/v1.0.0/), [unicode](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Unicode_character_class_escape), [version](https://semver.org/).
- Lines 45–62. Preserve each identity once and distinguish breaking footers from normal prose. [commits](https://www.conventionalcommits.org/en/v1.0.0/), [format](https://git-scm.com/docs/pretty-formats).
- Lines 63–81. Propose a stable version by compatibility impact and retain an explicit review path. [version](https://semver.org/), [bigint](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/BigInt), [commits](https://www.conventionalcommits.org/en/v1.0.0/).
- Lines 82–87. Publish reviewed outcomes and verify user-facing navigation. [changes](https://keepachangelog.com/en/1.1.0/), [react](https://react.dev/reference/react-dom/components/common), [locator](https://playwright.dev/docs/locators).
- Lines 88–96. Isolate source and verify archives and exports independently. [worktree](https://git-scm.com/docs/git-worktree), [status](https://git-scm.com/docs/git-status), [pack](https://pnpm.io/cli/pack), [workspace](https://pnpm.io/workspaces), [exports](https://nodejs.org/api/packages.html).
- Lines 97–102. Verify direct and transitive package identities, aliases and attested subjects. [alias](https://docs.npmjs.com/cli/v11/using-npm/package-spec/), [lockfile](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/), [verify](https://slsa.dev/spec/v1.1/verifying-artifacts).
- Lines 103–115. Preserve separate provenance and local qualification evidence. [provenance](https://slsa.dev/spec/v1.1/provenance), [verify](https://slsa.dev/spec/v1.1/verifying-artifacts), [crypto](https://nodejs.org/api/crypto.html).
- Lines 116–123. Rehearse offline installation and check published bytes independently. [registry](https://docs.npmjs.com/cli/v11/commands/npm-publish/), [install](https://docs.npmjs.com/cli/v11/commands/npm-ci/), [cache](https://docs.npmjs.com/cli/v11/commands/npm-cache/), [archive](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 124–129. Check serving version allocations, routes and browser evidence. [workers](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/), [deployment](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/gradual-deployments/), [access](https://playwright.dev/docs/accessibility-testing), [lighthouse](https://developer.chrome.com/docs/lighthouse/performance/performance-scoring).
- Lines 130–135. Use the exact remote tag, approved notes and per-channel verification. [mcp](https://github.com/github/github-mcp-server), [history](https://docs.github.com/en/rest/commits/commits), [release](https://cli.github.com/manual/gh_release_create), [view](https://cli.github.com/manual/gh_release_view), [tags](https://docs.github.com/en/rest/git/tags).

### tests/release-history.test.mjs

- Lines 1–14. Load the actual example and construct delimited Git records. [node](https://nodejs.org/api/test.html), [format](https://git-scm.com/docs/pretty-formats).
- Lines 15–39. Check emoji prefixes, scopes, breaking footer variants and unique attribution. [unicode](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Unicode_character_class_escape), [commits](https://www.conventionalcommits.org/en/v1.0.0/), [assert](https://nodejs.org/api/assert.html).
- Lines 40–58. Test precedence, internal changes and unknown history. [version](https://semver.org/), [commits](https://www.conventionalcommits.org/en/v1.0.0/).
- Lines 59–69. Reject unsupported versions and malformed or repeated identities. [version](https://semver.org/), [format](https://git-scm.com/docs/pretty-formats), [assert](https://nodejs.org/api/assert.html).

## External boundary

Local and extracted tests use synthetic log bytes. They do not establish a tagged production release, package provenance, registry delivery, consumer adoption or public announcements.

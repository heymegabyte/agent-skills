# Portable prompt checks

Run the portable suites before the existing catalog stages. Keep the real Bun handoff in its own command. Both commands must fail on test errors.

## Section research

### package.json

- Lines 63–65. Use [Node test discovery](https://nodejs.org/docs/latest-v24.x/api/test.html) with explicit paths to avoid starting unrelated integrations.
- Lines 63–65. Cap [file concurrency](https://nodejs.org/docs/latest-v24.x/api/cli.html#--test-concurrency) at four. Preserve the existing [npm script](https://docs.npmjs.com/cli/v11/commands/npm-run/) failure chain.

### tests/evidence-gated-deliberation.test.ts

- Lines 302–331. Read the simulated provider request from [file descriptor zero](https://nodejs.org/api/fs.html#fsreadfilesyncpath-options). Keep the retry and permanent mismatch assertions.
- Lines 306–308. Use a [CommonJS extension](https://nodejs.org/api/packages.html#type) so the executable is independent of its temporary parent package.

### tests/prompt-hydration-fixtures.ts

- Lines 1–15. Resolve the manifest relative to [the module directory](https://nodejs.org/api/esm.html#importmetadirname) so the test does not depend on the calling directory.
- Lines 16–26. Share the synthetic request across runtimes. Use [erasable TypeScript](https://nodejs.org/docs/latest-v24.x/api/typescript.html) without a build step.

### tests/prompt-hydration-entrypoints.test.ts

- Lines 1–8. Import the fixture with its explicit extension under [Node TypeScript module resolution](https://nodejs.org/docs/latest-v24.x/api/typescript.html).
- Lines 9–126. Keep manifest, supported wrappers, admission and rejection checks in the portable [test runner](https://nodejs.org/docs/latest-v24.x/api/test.html).

### tests/governed-handoff.test.ts

- Lines 1–21. Run the real wrapper with temporary request and adapter files. Use [child process timeouts](https://nodejs.org/api/child_process.html#child_processspawnsynccommand-args-options).
- Lines 22–37. Require the matching request to reach the fixture through [Bun](https://bun.sh/docs/runtime/standards). Reject malformed and mismatched requests before adapter startup.

### README.md

- Lines 319–323. Document the two [npm commands](https://docs.npmjs.com/cli/v11/commands/npm-run/) and runtime requirements separately.

## Negative controls

- An isolated copy with one failing native router fixture stopped the catalog before doctrine checks.
- With Bun absent the portable suite passed and the dedicated handoff failed. Restoring Bun exercised the trusted host successfully.

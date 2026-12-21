# Catch missing catalog tests

The old inline command listed 175 Node files. Comparing it to root test files and all named npm scripts identified 75 additional Node tests and three Python tests. The new runner includes the original files and treats new tests as catalog tests by default.

- Discover only regular test files directly under tests. Keep runtime helpers, nested packages and live canaries outside implicit discovery.
- Maintain explicit assignments for earlier steps and specialist commands. Verify the literal test arguments of the current npm scripts. This check supports the simple command format used by this repository.
- Run Python files individually because their dotted filenames do not follow unittest discovery import conventions. Limit Node file concurrency to four and propagate failed or interrupted children.
- The original evaluation used a placeholder readiness digest. Compute the result while the existing temporary checkout is available. Compare the generated report to the unchanged historical artifact.
- Linux supplies the real renameat2 exchange. macOS checks refusal and portable Git validation. Test references in this change describe source checkout behavior.

## Section review

### package.json

- Lines 1–15. Inspect package identity, repository and license metadata. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json).
- Lines 16–26. Retain installed commands and module exports. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json).
- Lines 27–39. Preserve lifecycle setup and named lint commands. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/using-npm/scripts).
- Lines 40–52. Keep operational checks independently callable. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-run/).
- Lines 53–59. Distinguish release, MCP and generated client suites. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 60–64. Check routing, doctrine and hydration prerequisites. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 65–66. Expose the normal test command and replace the inline list with discovery. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-test).
- Lines 67–77. Keep environment-dependent context checks separate. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-run/).
- Lines 78–86. Retain validation and standalone policy commands. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/using-npm/scripts).
- Lines 87–104. Inspect discovery keywords separately from package contents. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json).
- Lines 105–138. Check inclusion of numbered categories, packs and references. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-pack).
- Lines 139–183. Inspect policy, skill, fixture and template inclusions. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-pack).
- Lines 184–215. Check script and provider metadata included in the archive. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-pack).
- Lines 216–253. Verify installation defaults, license, references and Python cache exclusions. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-pack).
- Lines 254–262. Keep publication and consumer mode unchanged. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json).
- Lines 263–286. Check development and bundled dependency declarations against installed package verification. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json).

### README.md

- Lines 319–325. Document source command, discovery, dedicated checks and host requirements. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-test).

### tests/run-catalog.mjs

- Lines 1–9. Resolve the source root relative to the module. [nodejs.org](https://nodejs.org/api/url.html).
- Lines 10–35. Identify tests already run by prerequisite steps. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/using-npm/scripts).
- Lines 36–65. Record specialized suites without suppressing shared catalog tests. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-run/).
- Lines 66–75. Reject nonregular test entries. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 76–94. Check prerequisite commands and literal assigned file arguments. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/using-npm/scripts).
- Lines 95–104. Partition files deterministically and reject unsupported suffixes. [nodejs.org](https://nodejs.org/api/cli.html).
- Lines 105–115. Pass paths as arguments and propagate failures or signals. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 116–120. Report inventory size and return the runner outcome. [nodejs.org](https://nodejs.org/api/process.html).

### tests/catalog-inventory.test.mjs

- Lines 1–23. Check npm wiring, representative restored suites and dedicated checks. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 24–36. Exercise new files, missing files, broken scripts and unsupported extensions. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 37–53. Run failing Python and Node children from a path containing spaces and check signal handling. [nodejs.org](https://nodejs.org/api/child_process.html).

### bin/evaluate-operational-scenarios.ts

- Lines 1–23. Resolve committed fixture paths independently of working directory. [nodejs.org](https://nodejs.org/api/url.html).
- Lines 24–32. Bind fixture identifiers to file bytes. [nodejs.org](https://nodejs.org/api/crypto.html).
- Lines 33–45. Compute readiness before the temporary checkout is removed. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 46–71. Check catalog scope and schema assertions. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 72–90. Require an actual gate result while retaining controlled provider attribution. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 91–103. Keep the narrow fix scenario proportional. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 104–127. Check that scoped learning preserves unrelated records. [nodejs.org](https://nodejs.org/api/util.html).
- Lines 128–175. Keep the four controlled result records and limits on their interpretation. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 176–191. Validate report shape and compare a fresh replay before returning success. [nodejs.org](https://nodejs.org/api/util.html).

### tests/operational-scenarios-evaluation.test.ts

- Lines 1–26. Compare the complete evaluation against committed evidence. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 27–47. Reject fabricated provenance and empty observations. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 48–58. Run the CLI with isolated temporary storage and check cleanup. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 59–71. Reject mismatched scenarios, observations and input bytes. [nodejs.org](https://nodejs.org/api/util.html).

### tests/fleet-checkout-switch.test.py

- Lines 1–28. Create disposable commits with fixture-local Git identity. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 29–40. Verify untracked work survives refusal. [git-scm.com](https://git-scm.com/docs/git-status).
- Lines 41–49. Simulate an unsupported host and check for filesystem side effects. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 50–71. Keep real directory exchange restricted to supported Linux hosts. [man7.org](https://man7.org/linux/man-pages/man2/rename.2.html).
- Lines 72–98. Exercise injected validation failure, activation and rollback with inode checks. [docs.python.org](https://docs.python.org/3/library/unittest.html).

### tests/model-openspec-planner.test.ts

- Lines 1–36. Bind the local authority fixture to exact input. [nodejs.org](https://nodejs.org/api/crypto.html).
- Lines 37–62. Check authorized sessions and isolate the checkout from prompts. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 63–105. Require an approved batch and a single materialization. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 106–130. Exercise unsafe paths, cycles, missing dependencies and ownership collisions. [nodejs.org](https://nodejs.org/api/path.html).
- Lines 131–147. Restore inherited Git environment after each fixture. [nodejs.org](https://nodejs.org/api/process.html).
- Lines 148–177. Preserve dirty and staged changes on refusal. [git-scm.com](https://git-scm.com/docs/git-status).
- Lines 178–193. Check committed files and source-bound delivery evidence. [git-scm.com](https://git-scm.com/docs/git-diff).
- Lines 194–229. Compare baseline and integrated content and detect changed acceptance evidence. [git-scm.com](https://git-scm.com/docs/git-show).
- Lines 230–251. Create detached workers from one base. [git-scm.com](https://git-scm.com/docs/git-worktree).
- Lines 252–268. Check divergent integration parents and exact accepted source blobs. [git-scm.com](https://git-scm.com/docs/git-merge).
- Lines 269–281. Retain recovery references after conflicting worktree removal. [git-scm.com](https://git-scm.com/docs/git-update-ref).

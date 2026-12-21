# Deep check evidence

## Decisions

- Keep the workflow manual. Its artifact step takes the entire evidence root. Use the printed per-run path for direct consumers.
- Use exact tool versions and the advisory Knip option. Do not convert process failures to findings. Preserve the first failed status and continue independently selected checks.
- Keep source-bearing logs private. The default local folder is ignored in this repository. A custom output root and any uploaded artifact remain the operator's responsibility.
- The pinned duplication scanner discovers .jscpd.json, .config/jscpd.json and the jscpd package field. Preserve those settings in a separate copy and append exclusions for generated evidence.
- A legacy .jscpd.jsonc file must contain strict JSON. The pinned scanner rejected comments in a direct config test. Invalid configuration fails visibly.
- Reject zero analyzed sources, including a repository containing only files below the minimum token count. An empty scan cannot establish a clean baseline.
- The report validator checks structure and totals. A clone report remains advisory. No automatic edits, deletions, hosted workflows or scheduler changes.

## Verification

- Four regression groups failed on the original wrapper. A fifth test covers rescanning prior reports. All five now pass.
- Real Knip 6.57.0 reported unused dependencies with status zero. Invalid configuration returned two in each mode while jscpd still completed.
- Real jscpd 5.4.4 counted two files and one clone on both repeated runs. A configured exclusion left one source and zero clones twice.
- The repository baseline completed locally. The one-line fixture produced a zero-source report and the wrapper returned two. Raw reports stay outside version control.

### bin/deep-check-knip-jscpd.sh

- Lines 1–13. Keep dated artifacts under the existing manual workflow root. [docs.github.com](https://docs.github.com/en/actions/how-tos/writing-workflows/choosing-what-your-workflow-does/storing-and-sharing-data-from-a-workflow).
- Lines 14–20. Use strict shell settings, private permissions and pinned defaults. [man7.org](https://man7.org/linux/man-pages/man1/bash.1.html).
- Lines 21–40. Explain invocation, evidence paths and mode selection. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npx/).
- Lines 41–56. Check argument presence before shifting. [man7.org](https://man7.org/linux/man-pages/man1/bash.1.html).
- Lines 57–73. Handle dry runs, help and mode errors explicitly. [man7.org](https://man7.org/linux/man-pages/man1/bash.1.html).
- Lines 74–82. Restrict package specifiers to exact release versions. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-exec/).
- Lines 83–93. Resolve target and output before changing working directories. [www.shellcheck.net](https://www.shellcheck.net/wiki/SC2164).
- Lines 94–99. Require the CLI runtime for live checks. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npx/).
- Lines 100–105. Allocate a fresh private directory beneath the UTC date. [man7.org](https://man7.org/linux/man-pages/man3/mkdtemp.3.html).
- Lines 106–111. Keep raw diagnostics away from workflow command processing. [docs.github.com](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-commands).
- Lines 112–118. Use advisory Knip findings and record real failures. [knip.dev](https://knip.dev/reference/cli).
- Lines 119–124. Pass comma-delimited reporters as a single argument. [www.shellcheck.net](https://www.shellcheck.net/wiki/SC2054).
- Lines 125–131. Discover repository configuration before applying generic exclusions. [github.com](https://github.com/kucherenko/jscpd).
- Lines 132–142. Preserve the baseline and write an exclusive private copy. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 143–151. Report invalid configuration and select scanner arguments. [jscpd.dev](https://jscpd.dev/).
- Lines 152–158. Locate the fresh JSON output after successful execution. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 159–164. Require a positive source count and consistent clone count. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger).
- Lines 165–171. Propagate validation failures and record the scan outcome. [www.shellcheck.net](https://www.shellcheck.net/wiki/SC2312).
- Lines 172–178. Run normal and strict production scans independently before returning status. [knip.dev](https://knip.dev/features/production-mode).

### tests/deep-check-reports.test.mjs

- Lines 1–9. Use native Node test fixtures and a repository-relative script. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 10–18. Simulate failure codes and capture command arguments. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 19–31. Generate missing, malformed, empty and linked report cases. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 32–38. Create a temporary directory with spaces and register cleanup. [nodejs.org](https://nodejs.org/api/os.html).
- Lines 39–46. Run the wrapper with an isolated home and fake npx. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 47–59. Check the scanner log and emitted evidence directory. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 60–74. Validate choices without executing commands or writing evidence. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-exec/).
- Lines 75–90. Check advisory mode and independent status propagation. [knip.dev](https://knip.dev/reference/cli).
- Lines 91–107. Check caller-relative paths, permissions and same-day freshness. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 108–124. Cover the supported repository configuration locations. [github.com](https://github.com/kucherenko/jscpd).
- Lines 125–139. Verify generated exclusions and unchanged source settings. [nodejs.org](https://nodejs.org/api/assert.html).

### .gitignore

- Lines 25–27. Ignore only the root default evidence directory. [git-scm.com](https://git-scm.com/docs/gitignore).

### .jscpd.json

- Lines 1–4. Document manual invocation and retain the local token threshold and Git exclusions. [jscpd](https://github.com/kucherenko/jscpd).
- Lines 5–26. Keep existing patterns intact and append only report exclusions at runtime. [jscpd configuration](https://jscpd.dev/).

## Follow-up finding

- High priority. The scanner found duplicated effort classification in bin/effort-escalator.ts and control-plane/openclaw-fleet/cli.ts. The standalone classifier assigned low effort to a threat model review mentioning formatting.
- Align the precedence of required frontier work across both entry points, preserving standalone deployment. Check mixed prompts, forced throughput and routine wakes against the shipped adapter before changing consumers.

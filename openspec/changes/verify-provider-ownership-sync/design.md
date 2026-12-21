# Verify provider ownership instructions

## Scope and evidence

- Four local instruction files each contained one full ownership section matching CLAUDE.md. Their sizes differed from the source files. Compact AGENTS.md and GEMINI.md use one canonical bullet.
- Verify the installed policy at the four fleet destinations. Compare full files only inside an isolated copy of the fleet instruction step. This supersedes the whole-file installation comparison in change-ownership-verification-suite.
- [Codex](https://developers.openai.com/codex/guides/agents-md/) can use another home or an override. [Gemini](https://geminicli.com/docs/cli/gemini-md/) can load hierarchical context. Session behavior needs separate evidence.
- [Claude](https://code.claude.com/docs/en/memory) and [OpenCode](https://opencode.ai/docs/rules/) also support layered instructions. Native additions outside the managed passage remain untouched.
- The extracted writer retains every nonblank line of the expanded remote script in order. Only the instruction step ran in a temporary home. No host convergence, skill installation or actual handler execution was attempted.
- Both local Bash versions reported 16 passes and two limitations. ShellCheck and the Bash syntax tree accepted the revised script. The tests inject a duplicate on pass two and simulate failed validators.
- The proposal byte threshold is a structural check. The single status snapshot cannot prove causality or independent work.

## Section review

### bin/verify-change-ownership.sh

- Lines 1–17. Resolve the checkout independently of CDPATH and keep the existing logging fallback. [man7.org](https://man7.org/linux/man-pages/man1/bash.1.html).
- Lines 18–36. Separate failure and limitation counts and disable telemetry for local validation. [man7.org](https://man7.org/linux/man-pages/man1/bash.1.html).
- Lines 37–45. Propagate provider verification failures. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 46–52. Use the cross-link CLI exit code with its local --ci option. [nodejs.org](https://nodejs.org/api/cli.html).
- Lines 53–59. Check the command status and require a nonempty passing ownership test summary. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 60–65. Validate each workflow change strictly. [raw.githubusercontent.com](https://raw.githubusercontent.com/Fission-AI/OpenSpec/main/docs/cli.md).
- Lines 66–75. Classify missing or short proposals explicitly. [man7.org](https://man7.org/linux/man-pages/man1/bash.1.html).
- Lines 76–92. Decode one JSON status snapshot and propagate producer failures via pipefail. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 93–104. Limit the success claim to checks executed and preserve exit status. [man7.org](https://man7.org/linux/man-pages/man1/bash.1.html).

### bin/sync-fleet-harnesses.ts

- Lines 561–568. Share the existing home-relative mapping with the local verifier. [nodejs.org](https://nodejs.org/api/os.html).
- Lines 569–580. Retain the existing directory creation and instruction write operations. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 581–596. Keep machine setup outside the isolated writer and interpolate the same script into the fleet command. [nodejs.org](https://nodejs.org/api/typescript.html).

### bin/verify-provider-ownership.mjs

- Lines 1–12. Identify the configured fleet paths independently of live instruction precedence. [developers.openai.com](https://developers.openai.com/codex/guides/agents-md/).
- Lines 13–21. Accept exactly one full section or compact policy line after line-ending normalization. [code.claude.com](https://code.claude.com/docs/en/memory).
- Lines 22–32. Compare native or full text without changing local instructions. [opencode.ai](https://opencode.ai/docs/rules/).
- Lines 33–48. Check event groups, handlers, command type and exact checkpoint command. [code.claude.com](https://code.claude.com/docs/en/hooks).
- Lines 49–55. Stage only canonical instruction files in a disposable home. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 56–61. Run the shared instruction step twice with a bounded child process. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 62–71. Compare each pass with the original sources and clean up on exceptions. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 72–81. Guard CLI execution and propagate verification failures. [nodejs.org](https://nodejs.org/api/cli.html).

### tests/provider-ownership.test.mjs

- Lines 1–12. Run fixtures with the catalog test runner. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 13–23. Exercise compact files and native overlays in a separate home. [geminicli.com](https://geminicli.com/docs/cli/gemini-md/).
- Lines 24–34. Reject missing, changed or repeated policies and prove the inspected content survives. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 35–46. Exercise duplicate groups, empty handlers and replaced commands. [code.claude.com](https://code.claude.com/docs/en/hooks).
- Lines 47–55. Assert a second-pass-only mutation fails at the affected destination. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 56–69. Create isolated executable fixtures for the audit, claim and status commands. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 70–79. Assert command outcomes including valid output followed by a failing producer. [nodejs.org](https://nodejs.org/api/child_process.html).

### docs/ARCHITECTURE.md

- Lines 485–488. Regenerating the [filesystem inventory](https://nodejs.org/api/fs.html) increased the tool count from 224 to 225.
- Lines 705–707. Check the new verifier link between its sorted neighbors using the [map tests](https://nodejs.org/api/test.html).

## Qualification review

These ranges cover control-plane/rtk-contract.py after the changes. The original review covered lines 1–1456 at 216a944e.

- Lines 1–60 review [Python decoding](https://docs.python.org/3/library/json.html) and [object member uniqueness](https://www.rfc-editor.org/rfc/rfc8259.html). Reject duplicate names, non-finite numbers and excessive nesting. Compare nested fixture types including booleans and integers.
- Lines 61–71 use a small [subprocess environment](https://docs.python.org/3/library/subprocess.html) because [Git hooks](https://git-scm.com/docs/githooks) export checkout and index selectors. Keep disposable Git operations inside fixture directories.
- Lines 72–209 cover pinned rewrite outcomes, [Codex events](https://developers.openai.com/codex/hooks/), [Gemini tools](https://geminicli.com/docs/hooks/reference/), [Git porcelain](https://git-scm.com/docs/git-status) and [grep status](https://man7.org/linux/man-pages/man1/grep.1.html). CLI-specific decisions are release expectations, not general provider guarantees.
- Lines 210–287 use [worker pools](https://docs.python.org/3/library/concurrent.futures.html) to check 30 independent databases and 870 cross-store recovery attempts. Each lane must report exactly one command as an integer.
- Lines 288–378 cover [RTK recovery](https://github.com/rtk-ai/rtk), adapter ownership, retention and pruning with [file timestamps](https://docs.python.org/3/library/os.html). Check expired, active and fresh stores separately.
- Lines 379–450 check byte-for-byte retrieval, zero-match queries, private journals and duplicate-store errors. Distinguish missing evidence from zero using [JSON null](https://docs.python.org/3/library/json.html).
- Lines 451–493 cover [Vitest reporters](https://vitest.dev/guide/reporters) and notice handling. Preserve raw output when diagnostics exceed the known notice.
- Lines 494–559 check the [Claude post-tool response](https://code.claude.com/docs/en/hooks) and gateway handoff. Malformed response shapes fail the check.
- Lines 560–593 preserve exact [OpenTofu plan results](https://opentofu.org/docs/cli/commands/plan/), [Terraform JSON](https://developer.hashicorp.com/terraform/cli/commands/show), porcelain, structured output and shell redirections.
- Lines 594–652 cover local custom filter behavior, inline tests and file changes against [RTK upstream](https://github.com/rtk-ai/rtk). Verify reversion to original output after a digest change.
- Lines 653–696 create a real [merge conflict](https://git-scm.com/docs/git-status) in a temporary repository. Avoid passing the calling checkout to any Git command.
- Lines 697–748 exercise [signals and timeouts](https://docs.python.org/3/library/subprocess.html) and [missing-command exit 127](https://man7.org/linux/man-pages/man1/bash.1.html). Preserve the original diagnostic.
- Lines 749–804 compare [TypeScript noEmit](https://www.typescriptlang.org/tsconfig/noEmit.html) with [pnpm executable resolution](https://pnpm.io/cli/exec) under a Unicode workspace path.
- Lines 805–861 check one [ESLint JSON](https://eslint.org/docs/latest/use/formatters/) warning and validate integer counts before evaluating the rule.
- Lines 862–918 distinguish [Playwright list and JSON reporters](https://playwright.dev/docs/test-reporters) and check exact statistics for passing and failing cases.
- Lines 919–1004 review [Jest JSON and path selection](https://jestjs.io/docs/cli) with native and bypassed invocations. Counts and interruption flags must agree.
- Lines 1005–1079 compare [native recall](https://github.com/rtk-ai/rtk) with raw grep output after deleting the source. Require typed accounting in the candidate release.
- Lines 1080–1110 check [Antigravity hook registration](https://antigravity.google/docs/hooks) and reject a numeric substitute for enabled.
- Lines 1111–1168 check repeated [RTK Codex registration](https://github.com/rtk-ai/rtk/blob/develop/hooks/codex/README.md) in a synthetic profile. Require the documented command and preserve unrelated entries.
- Lines 1169–1250 cover [ripgrep output](https://raw.githubusercontent.com/BurntSushi/ripgrep/master/GUIDE.md) across widths, explicit filenames and multiple paths. Native recall differences remain observations. Bypass must preserve exact bytes.
- Lines 1251–1278 compare successful and failed [mise tasks](https://mise.jdx.dev/cli/run.html) including working directory and diagnostics.
- Lines 1279–1330 require both local branches in [local and combined views](https://git-scm.com/docs/git-branch). Remote alias presentation remains version-specific.
- Lines 1331–1366 isolate [Git initialization](https://git-scm.com/docs/git-init) and status commands before testing a filename containing a status phrase.
- Lines 1367–1411 compare stdout-only failures against [the current release](https://github.com/rtk-ai/rtk/releases/tag/v1.2.1) and [candidate release](https://github.com/rtk-ai/rtk/releases/tag/v1.3.0). Keep the raw diagnostic in the adapter.
- Lines 1412–1509 reject ambiguous [argument abbreviations](https://docs.python.org/3/library/argparse.html), blank executable names and malformed version triples before creating a [temporary workspace](https://docs.python.org/3/library/tempfile.html).

## Test scope

- control-plane/tests/test_rtk_contracts.py lines 1–55 use disposable Git repositories and a synthetic branch filter. Both Git targets in the regression test are temporary.
- Lines 56–97 check all 30 accounting lanes, malformed JSON and argument validation with [mock subprocesses](https://docs.python.org/3/library/unittest.mock.html).
- Lines 98–140 verify hook registration, repeated setup, nested counters and boolean fields.
- The initial six tests exposed 24 failing assertions and three errors. All eight new tests passed on both Python interpreters and all 45 RTK tests passed together. No live provider, RTK binary or real profile was exercised.

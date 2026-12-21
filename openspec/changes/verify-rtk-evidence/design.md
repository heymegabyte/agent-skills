# Paired RTK receipt checks

With Python 3.11 or later and PyYAML installed, run `python3 -B tests/rtk-paired.test.py`. The tests use synthetic streams and a temporary Claude stand-in. They require no subscription and never invoke a model. Keep the [live workload](../evaluate-rtk-paired-workloads/proposal.md) explicitly opt-in.

The archived Sonnet workload presented 1,218 of 22,658 callback bytes. That rounds to a 94.6% reduction. Both filtered observations took longer than their paired controls. A separate executable fixture has different line lengths. Compare within each workload and keep cache fields distinct. No billing inference follows from these measurements.

The evaluator requires a resolved Sonnet model name, a single ordered foreground Bash call and response, a fresh session per turn and unchanged input bytes. It accepts either the original bytes or removal of one final newline. Absent usage remains unknown. Recovery reads the uniquely referenced private artifact without replaying the command.

The subscription wrapper clears the four billing overrides named in its source. Account selection remains with Claude. The configured 390-second evaluation budget accommodates the 15-second doctor, 10-second baseline, four 75-second launches and two 10-second recovery reads with 45 seconds of margin. Promptfoo 0.126.0 reads evaluateOptions.timeoutMs in the evaluator. Its ScriptCompletionProvider forwards the working directory and environment to execFile. The outer timer can report a timeout without terminating the child. The runner reports a failed provider receipt on collection errors. A provider timeout or transport failure can still interrupt the process.

## Reproduction evidence

Inspected the [pinned distribution](https://registry.npmjs.org/promptfoo/-/promptfoo-0.126.0.tgz) offline after packing without lifecycle scripts. The schema in tables-iChROb_a.cjs accepts evaluateOptions.timeoutMs. The evaluation loop in src-Bw6cizwb.cjs reads it. The script provider in providers-vgtfzX0Z.cjs supplies three arguments after the script name and does not pass config.timeout to the subprocess.

## Section review

### evals/rtk-claude-receipt.py

- Lines 1–13. Keep direct, cache creation, cache read and output counts separate. [platform.claude.com](https://platform.claude.com/docs/en/build-with-claude/prompt-caching).
- Lines 14–20. Reject duplicate event keys before interpretation. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 21–38. Require one initialization and terminal result and preserve session identity only in memory. [code.claude.com](https://code.claude.com/docs/en/agent-sdk/typescript).
- Lines 39–56. Reject mixed sessions and user or assistant events outside the active turn. [code.claude.com](https://code.claude.com/docs/en/agent-sdk/typescript).
- Lines 57–68. Require the assistant to issue the tool call before its user-side result. [code.claude.com](https://code.claude.com/docs/en/agent-sdk/typescript).
- Lines 69–81. Check the literal command, foreground execution, response identifier and success. [code.claude.com](https://code.claude.com/docs/en/cli-reference).
- Lines 82–94. Keep marker visibility and exact final answer separate. [code.claude.com](https://code.claude.com/docs/en/headless).
- Lines 95–113. Return only safe measurements and leave unavailable counters unknown. [platform.claude.com](https://platform.claude.com/docs/en/build-with-claude/prompt-caching).

### evals/rtk-claude-paired.py

- Lines 1–20. Load the sibling receipt parser by resolved path. [docs.python.org](https://docs.python.org/3/library/runpy.html).
- Lines 21–29. Suppress inherited ripgrep configuration across the two modes. [github.com](https://github.com/BurntSushi/ripgrep/blob/master/GUIDE.md).
- Lines 30–48. Use the same model request, literal Bash command and stream format. [code.claude.com](https://code.claude.com/docs/en/cli-reference).
- Lines 49–58. Measure elapsed time using the monotonic clock. [docs.python.org](https://docs.python.org/3/library/time.html).
- Lines 59–76. Only recover a unique reference and accept at most one removed trailing newline. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 77–83. Keep task correctness distinct from byte parity. [code.claude.com](https://code.claude.com/docs/en/headless).
- Lines 84–105. Preserve the doctor gate for release identity before running the workload. [github.com](https://github.com/rtk-ai/rtk/releases/tag/v1.2.1).
- Lines 106–118. Generate one synthetic marker and verify the independent 250-row output. [docs.python.org](https://docs.python.org/3/library/secrets.html).
- Lines 119–137. Allocate separate stores and require stable fixture bytes and independent sessions. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 138–153. Limit opt-in argument shapes and use a failed receipt for provider collection errors. [www.promptfoo.dev](https://www.promptfoo.dev/docs/providers/custom-script/).

### control-plane/rtk-claude-launch.py

- Lines 1–13. Resolve binaries through the process environment. [docs.python.org](https://docs.python.org/3/library/shutil.html).
- Lines 14–32. Use the supplied private artifact directory or allocate a fresh one. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 33–48. The scoped hook runs after Bash execution. [code.claude.com](https://code.claude.com/docs/en/hooks).
- Lines 49–66. Preserve explicit settings and the process-local disable switch. [code.claude.com](https://code.claude.com/docs/en/cli-reference).
- Lines 67–74. Replace the opt-in launcher process with the repository wrapper and forward the argument vector. [docs.python.org](https://docs.python.org/3/library/os.html).

### evals/rtk-claude.promptfoo.yaml

- Lines 1–5. The custom script receives the case, options and context. [www.promptfoo.dev](https://www.promptfoo.dev/docs/providers/custom-script/).
- Lines 6–11. Use the evaluator timeout and disable cache and parallel runs. [www.promptfoo.dev](https://www.promptfoo.dev/docs/configuration/reference/).
- Lines 12–14. Require a positive JSON receipt through the JavaScript assertion. [www.promptfoo.dev](https://www.promptfoo.dev/docs/configuration/expected-outputs/javascript/).

### tests/rtk-paired.test.py

- Lines 1–19. Load the provider without its live command entry point. [docs.python.org](https://docs.python.org/3/library/runpy.html).
- Lines 20–51. Model synthetic system, assistant, user and result events. [code.claude.com](https://code.claude.com/docs/en/agent-sdk/typescript).
- Lines 52–61. Parse the evaluation file and check the available time budget. [pyyaml.org](https://pyyaml.org/wiki/PyYAMLDocumentation).
- Lines 62–76. Assert privacy and independent answer grading. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 77–102. Exercise order, role, identity and duplicate field corruption. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 103–117. Prove ambiguous artifacts never trigger recovery. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 118–158. Mock the doctor, baseline and both execution modes without connecting a provider. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 159–169. Exercise replay and fixture changes across the complete comparison. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 170–197. Verify removal of environment overrides with a disposable CLI stand-in. [code.claude.com](https://code.claude.com/docs/en/authentication).

### openspec/changes/qualify-rtk-native-shell-interception/evidence.md

- Lines 1152–1156. Identify the separate historical Sonnet workload and callback boundary. [code.claude.com](https://code.claude.com/docs/en/headless).
- Lines 1157–1165. Keep cache observations separate from the 94.6 percent byte reduction. [platform.claude.com](https://platform.claude.com/docs/en/build-with-claude/prompt-caching).
- Lines 1166–1168. Preserve the reported single trailing newline difference and recovery scope. [github.com](https://github.com/BurntSushi/ripgrep/blob/master/GUIDE.md).

### openspec/changes/evaluate-rtk-paired-workloads/proposal.md

- Lines 1–10. Tool payload changes alone cannot establish billing effects. [platform.claude.com](https://platform.claude.com/docs/en/build-with-claude/prompt-caching).
- Lines 11–20. Use the same hook setup except for the process-local control. [code.claude.com](https://code.claude.com/docs/en/hooks).
- Lines 21–33. Keep the matched turn contract and preserve unknown usage. [code.claude.com](https://code.claude.com/docs/en/agent-sdk/typescript).
- Lines 34–52. Keep both user-selected invocation paths and an explicit live gate. [www.promptfoo.dev](https://www.promptfoo.dev/docs/providers/custom-script/).
- Lines 53–75. Treat the literal search flags and answer variation as fixture-specific. [github.com](https://github.com/BurntSushi/ripgrep/blob/master/GUIDE.md).
- Lines 76–98. Preserve reported parity and exact-answer denominators separately. [code.claude.com](https://code.claude.com/docs/en/headless).
- Lines 99–106. Candidate observations do not replace the historical active release. [github.com](https://github.com/rtk-ai/rtk/releases/tag/v1.2.1).
- Lines 107–128. The OpenCode measurements describe a separate client and route. [opencode.ai](https://opencode.ai/docs/cli/).

### openspec/changes/evaluate-rtk-paired-workloads/specs/evidence-integrity/spec.md

- Lines 1–10. Withhold financial conclusions without comparable provider evidence. [platform.claude.com](https://platform.claude.com/docs/en/build-with-claude/prompt-caching).

## Integration with concurrent rule publication

The upstream revision 3dc87ce7 introduced two new rule files. The pack check counted 229 rules and the document count check rejected both claims of 227. Refresh the published totals and regenerate the offline guide.

### README.md

- Lines 21–21. Align the published category summary with the local [Git file inventory](https://git-scm.com/docs/git-ls-files).

### llms.txt

- Lines 3–3. Update the [reader summary](https://llmstxt.org/) after the pack check.

### llms-full.txt

- Lines 3–3. Preserve the [index](https://llmstxt.org/) as the exact prefix of the long guide.

### docs/ARCHITECTURE.md

- Lines 18–18. The [file inventory](https://git-scm.com/docs/git-ls-files) and core pack membership now include the two additions.
- Lines 69–69. Regenerate the [distinct tracked rule count](https://git-scm.com/docs/git-ls-files) from the source directories.
- Lines 205–205. Verify the portfolio rule [Markdown destination](https://spec.commonmark.org/0.31.2/) points to its tracked Markdown file.
- Lines 228–228. Verify the consumer shell rule [Markdown destination](https://spec.commonmark.org/0.31.2/) points to its tracked Markdown file.

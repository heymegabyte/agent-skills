# Managed policy round trips

## Decision

Keep the existing plain scalar metadata subset. Normalize line endings only to interpret the source. Keep the original string for digests and the target unchanged outside the exact managed range.

The test harness provides a deterministic Git response to exercise the file interface without a checkout. Existing source-revision tests cover real Git. The fixture contracts for installed drift, runtime and provider support describe separate checks.

## Section research

### bin/manage-policy-blocks.ts

- Lines 1–8. Use built-in modules and a CLI entry guard so imports remain usable from the generator. [child](https://nodejs.org/api/child_process.html).
- Lines 9–13. The manager recognizes its own exact HTML comments in Markdown. [block](https://spec.commonmark.org/0.31.2/#html-blocks).
- Lines 14–27. Distinguish source identity and digest from rendered text and the changed flag. [crypto](https://nodejs.org/api/crypto.html).
- Lines 28–37. Stable classifications let consumers distinguish validation failures from unexpected errors. [assert](https://nodejs.org/api/assert.html).
- Lines 38–41. Hash the source string before interpreting line endings. [crypto](https://nodejs.org/api/crypto.html).
- Lines 42–50. Strict decoding rejects malformed input and preserves a leading byte order mark. [utf](https://nodejs.org/api/util.html).
- Lines 51–58. Read plain fields within a line and reject repeated identity keys. Full YAML is outside this parser. [fm](https://yaml.org/spec/1.2.2/).
- Lines 59–62. Normalize BOM and CRLF only for extracting metadata and body. [fm](https://yaml.org/spec/1.2.2/).
- Lines 63–75. Preserve the version alias and validate the repository's forty-character revision format. [git](https://git-scm.com/docs/git-rev-parse).
- Lines 76–88. The truncated content digest stays independent of unrelated checkout changes. [crypto](https://nodejs.org/api/crypto.html).
- Lines 89–95. Enumerate all occurrences before choosing bounds. [regexp](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/matchAll).
- Lines 96–104. Reject duplicates and unmatched managed delimiters. [block](https://spec.commonmark.org/0.31.2/#html-blocks).
- Lines 105–112. Compute ordered slice offsets from the matched delimiters. [string](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/slice).
- Lines 113–116. Require the SHA-256 hexadecimal representation when extracting digest metadata. [crypto](https://nodejs.org/api/crypto.html).
- Lines 117–126. Keep compact quote extraction line-local and render the interpretation boundary when present. [quote](https://spec.commonmark.org/0.31.2/#block-quotes).
- Lines 127–136. Allow the exact legacy opener while refusing a damaged digest on a decorated opener. [block](https://spec.commonmark.org/0.31.2/#html-blocks).
- Lines 137–145. Upgrades from another digest still require the prior source and matching identity. [crypto](https://nodejs.org/api/crypto.html).
- Lines 146–152. Preserve the unmanaged prefix and suffix during replacement. [string](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/slice).
- Lines 153–167. Check the expected block against the exact target slice, including metadata. [assert](https://nodejs.org/api/assert.html).
- Lines 168–177. Treat launch errors and revision mismatch as separate failure cases. [child](https://nodejs.org/api/child_process.html).
- Lines 178–193. Validate supported modes and reject unknown or repeated options before resolving paths. [args](https://nodejs.org/api/process.html).
- Lines 194–206. Reject missing values and conflicting destination flags. [args](https://nodejs.org/api/process.html).
- Lines 207–212. Require string arguments at the point of use. [args](https://nodejs.org/api/process.html).
- Lines 213–222. Resolve inputs before verifying the selected checkout. [path](https://nodejs.org/api/path.html).
- Lines 223–230. Decode the current policy, previous policy and target consistently before projection. [utf](https://nodejs.org/api/util.html).
- Lines 231–235. Only install writes the resulting text. [file](https://nodejs.org/api/fs.html).
- Lines 236–249. Preserve separate fields for content-derived and checkout revisions. [git](https://git-scm.com/docs/git-rev-parse).
- Lines 250–259. Keep machine-readable results separate from standard error diagnostics. [args](https://nodejs.org/api/process.html).
- Lines 260–260. Set the exit code after the entrypoint returns. [args](https://nodejs.org/api/process.html).

### bin/__tests__/fixtures/prompt-policy-distribution/contracts.json

- Lines 1–4. Resolve the canonical fixture relative to the contract directory. [file](https://nodejs.org/api/fs.html).
- Lines 5–10. Bind rendered identity to the canonical digest. [crypto](https://nodejs.org/api/crypto.html).
- Lines 11–16. Check exact prefix and suffix preservation on legacy replacement. [string](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/slice).
- Lines 17–22. Reject duplicate delimiters instead of selecting the first match. [regexp](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/matchAll).
- Lines 23–28. Reject a missing closing comment. [block](https://spec.commonmark.org/0.31.2/#html-blocks).
- Lines 29–34. Keep a valid foreign digest distinct from malformed metadata. [crypto](https://nodejs.org/api/crypto.html).
- Lines 35–40. Verify explicit source selection separately from target file installation. [git](https://git-scm.com/docs/git-rev-parse).
- Lines 41–46. Publication uses the same projection with caller-managed delivery. [file](https://nodejs.org/api/fs.html).
- Lines 47–52. Installed instruction drift requires a separate report from the CLI receipt. [docs](https://developers.openai.com/codex/guides/agents-md/).
- Lines 53–58. Instruction presence alone does not establish a coordinator and worker handoff. [docs](https://developers.openai.com/codex/guides/agents-md/).
- Lines 59–66. A wrapper fixture cannot prove native hook invocation. [hook](https://code.claude.com/docs/en/hooks).

### tests/policy-blocks.test.mjs

- Lines 1–9. Exercise public functions and the actual CLI. [test](https://nodejs.org/api/test.html).
- Lines 10–15. Resolve the real fixture names from the contract. [file](https://nodejs.org/api/fs.html).
- Lines 16–21. Compare the exact result of replacing a legacy block and verify a stable second pass. [string](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/slice).
- Lines 22–30. Mutate required plain fields independently to cover empty and duplicate declarations. [fm](https://yaml.org/spec/1.2.2/).
- Lines 31–38. Compare the compact output with the hash of the unmodified CRLF source. [crypto](https://nodejs.org/api/crypto.html).
- Lines 39–43. Require the exact error classification on a truncated digest. [assert](https://nodejs.org/api/assert.html).
- Lines 44–50. Use per-test temporary directories and a deterministic revision stand-in. [file](https://nodejs.org/api/fs.html).
- Lines 51–61. Run a bounded installer with a private fixture environment. [child](https://nodejs.org/api/child_process.html).
- Lines 62–69. Compare raw bytes after upgrading text containing BOM and multibyte characters. [utf](https://nodejs.org/api/util.html).
- Lines 70–77. Reject malformed input and compare the target bytes after failure. [utf](https://nodejs.org/api/util.html).
- Lines 78–85. Exercise conflicting destinations, repeated targets and unknown options. [args](https://nodejs.org/api/process.html).

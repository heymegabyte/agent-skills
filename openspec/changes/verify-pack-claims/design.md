# Rule claim reports

Keep the shared YAML reader. Require a local rules directory and regular Markdown files. Decode a leading UTF-8 signature before locating the frontmatter. Render one parsed report per invocation and preserve the shared metadata contract.

## Section research

Ranges refer to the original files.

### bin/check-pack-frontmatter.sh

- Lines 1–21. Validate the documented arguments and use [Bash exit status handling](https://man7.org/linux/man-pages/man1/bash.1.html).
- Lines 22–28. Resolve the script location independently of [CDPATH](https://man7.org/linux/man-pages/man1/cd.1p.html). Only JSON mode needs the metadata helper.
- Lines 29–37. Require a complete [JSON report](https://docs.python.org/3/library/json.html) before deriving counts and exit status.
- Lines 38–58. Keep diagnostics on stderr, including mismatches, and preserve the current [process contract](https://nodejs.org/api/child_process.html).
- Lines 59–68. Use a [JSON encoder](https://docs.python.org/3/library/json.html) for the shared metadata and summary, including pass, fail and skip totals.

### bin/lib/pack_contract.py

- Lines 1–83. Preserve the existing [YAML mapping](https://yaml.org/spec/1.2.2/) and pack membership validation.
- Lines 84–113. Handle the optional [UTF-8 signature](https://docs.python.org/3/library/codecs.html) before checking the first delimiter.
- Lines 114–169. Keep overlap checks and use [explicit directory enumeration](https://docs.python.org/3/library/pathlib.html) to distinguish unreadable inventories from empty ones.
- Lines 170–184. Share inventory checks between claims and release verification. Preserve [JSON](https://docs.python.org/3/library/json.html) output.

### tests/pack-contract.test.mjs

- Lines 1–39. Reuse [temporary fixture cleanup](https://nodejs.org/api/test.html) and [spawnSync](https://nodejs.org/api/child_process.html) for both report modes.
- Lines 40–104. Keep malformed source, orphan and overlap checks. Exclude the checkout-wide router test from isolated verification.

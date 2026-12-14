# Verify the JSR dry run

- Deno 2.9.7 selected 1,091 regular files at the baseline. It skipped six aliases. Explicit exclusions keep canonical profiles discoverable.
- Use Deno's verbose simulation output as a version-sensitive interface. Reject missing markers or malformed rows. Keep dynamic import warnings visible.
- A matching inventory verifies selected paths only. Deno may rewrite source during publishing. A dry run does not prove registry availability.

## Section research

### bin/check-jsr-dry-run.mjs

- Lines 1–7. Keep the command and file handling inside Node built-ins. [cli](https://nodejs.org/api/child_process.html).
- Lines 8–19. Match tracked names using the manifest's POSIX globs and collect regular files. [path](https://nodejs.org/api/path.html).
- Lines 20–24. Require each excluded alias to be an actual symbolic link under agents. [fs](https://nodejs.org/api/fs.html).
- Lines 25–32. Keep each alias target available in the plugin's default agent directory. [claude](https://code.claude.com/docs/en/plugins-reference).
- Lines 33–38. Require the expected simulation identity and terminal success marker. [deno](https://docs.deno.com/runtime/reference/cli/publish/).
- Lines 39–46. Decode file URLs before checking relative path uniqueness. [url](https://nodejs.org/api/url.html).
- Lines 47–52. Compare the two sets in both directions. [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set/difference).
- Lines 53–68. Select NUL-delimited tracked files and require each catalog document and export to be tracked. [git](https://git-scm.com/docs/git-ls-files).
- Lines 69–79. Pass fixed arguments without a shell and bound the child runtime and buffers. [cli](https://nodejs.org/api/child_process.html).
- Lines 80–86. Preserve warnings and reject failed simulations before inventory comparison. [deno](https://docs.deno.com/runtime/reference/cli/publish/).

### tests/jsr-dry-run.test.mjs

- Lines 1–12. Use a self-contained package and temporary paths. [test](https://nodejs.org/api/test.html).
- Lines 13–28. Cover encoded spaces, Unicode, hash characters and CRLF. [url](https://nodejs.org/api/url.html).
- Lines 29–34. Reject truncated output, unrecognized rows and unrelated package IDs. [deno](https://docs.deno.com/runtime/reference/cli/publish/).
- Lines 35–40. Distinguish absent, extra and repeated entries. [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set/difference).
- Lines 41–55. Verify a sibling alias and exercise undeclared links and stale exclusions. [fs](https://nodejs.org/api/fs.html).

### bin/gen-harness-manifests.mjs

- Lines 127–127. Express the fixed sibling module as a literal relative import, retaining lazy loading. [esm](https://nodejs.org/api/esm.html).

### jsr.json

- Lines 157–167. Declare all six unsupported aliases explicitly and verify their canonical targets during the dry run. [jsr](https://jsr.io/docs/package-configuration).

### package.json

- Lines 62–63. Expose a separate real simulation command and run deterministic tests with catalog checks. [scripts](https://docs.npmjs.com/cli/v11/using-npm/scripts/).
- Lines 247–250. Remove nested Python caches from positive directory selections using [npm packlist exclusions](https://github.com/npm/npm-packlist).

### bin/lib/package-inventory.mjs

- Lines 61–66. Reject cached output even outside required members. [Python cache files](https://docs.python.org/3/tutorial/modules.html#compiled-python-files).

### tests/package-inventory.test.mjs

- Lines 116–126. Inject nested and flat compiled files independently into a passing inventory. [Node assertions](https://nodejs.org/api/assert.html#assertthrowsfn-error-message).

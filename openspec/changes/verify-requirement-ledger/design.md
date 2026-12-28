# Local ledger consistency

Use an exclusive sibling file as both the writer lock and pending snapshot. Only its owner can publish or discard it. Validate the final record before publishing any changes. Retain built-in Node APIs and avoid a new storage service.

An interrupted writer may leave a sibling lock. Check that no writer remains, inspect the pending snapshot and move it aside before retrying. The protocol assumes cooperating writers on a local filesystem. It makes no claim about directory durability after power loss. Coverage measures recorded links only.

## Section research

### bin/req.mjs

- Lines 1–43. Preserve the per-project [JSON Lines](https://jsonlines.org/) layout and [CLI exit conventions](https://clig.dev/). Code 2 denotes an uncovered active must.
- Lines 44–62. Resolve the ledger relative to [the current working directory](https://nodejs.org/docs/latest-v24.x/api/process.html). Honor [NO_COLOR](https://no-color.org/) for styled output.
- Lines 63–80. Decode UTF-8 before parsing [JSON](https://www.rfc-editor.org/rfc/rfc8259). Keep compatibility with blank separators. Only a missing file represents an absent ledger.
- Lines 81–99. Validate each record and all [edge arrays](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/isArray). A [Set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set) detects duplicate IDs.
- Lines 100–114. Acquire exclusive write ownership via [wx](https://nodejs.org/docs/latest-v24.x/api/fs.html#file-system-flags) before reading. Report contention without taking over a lock.
- Lines 115–131. Preserve permission bits, flush and close the [descriptor](https://nodejs.org/docs/latest-v24.x/api/fs.html) before [atomic replacement](https://man7.org/linux/man-pages/man2/rename.2.html). Clean up failed mutations.
- Lines 132–153. Avoid [unsafe integer](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger) rounding by computing with [BigInt](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/BigInt). Keep IDs as strings in JSON.
- Lines 154–164. Declare valid options per command. Compare [Node argument parsing](https://nodejs.org/api/util.html#utilparseargsconfig) for flag types and repeatability.
- Lines 165–196. Keep multi-value options, reject blank evidence, duplicate scalars and invalid filters. Return [usage errors](https://clig.dev/) before mutation.
- Lines 197–230. Preserve repeated criteria and complete arrays. Use one [ISO timestamp](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/toISOString) on creation.
- Lines 231–257. [Filter](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/filter) active requirements separately from literal open status. Blocked and in-progress musts still need links.
- Lines 258–275. Apply color before padding and split previews by code point. Avoid cutting surrogate pairs during [UTF-8 output](https://www.rfc-editor.org/rfc/rfc8259#section-8.2).
- Lines 276–300. Allocate IDs under the lock. Retain [machine-readable output](https://clig.dev/) and combine priority and status filters.
- Lines 301–326. Resolve loose IDs once and expose full edge lists through [JSON](https://www.rfc-editor.org/rfc/rfc8259) or plain text.
- Lines 327–371. Deduplicate links before checking the resulting closure. [Exclusive writes](https://nodejs.org/docs/latest-v24.x/api/fs.html) keep partial edits out of the committed file.
- Lines 372–404. Both commands require acceptance plus one proof link. Only explicit forced close may override this [CLI refusal](https://clig.dev/).
- Lines 405–438. Derive report and exit code from one decision. Use [exitCode](https://nodejs.org/docs/latest-v24.x/api/process.html#processexitcode) so a long JSON report drains.
- Lines 439–468. Human output uses the same uncovered list and allows [pending writes](https://nodejs.org/docs/latest-v24.x/api/process.html#processexitcode) to finish.
- Lines 469–485. Keep usage, priority updates and gate descriptions consistent with [CLI help conventions](https://clig.dev/).
- Lines 486–519. Resolve aliases before dispatch and separate diagnostics on [stderr](https://nodejs.org/docs/latest-v24.x/api/process.html) from structured output.

### tests/requirement-ledger.test.mjs

- Lines 1–25. Use [child processes](https://nodejs.org/api/child_process.html#child_processspawnsynccommand-args-options) with a timeout and disposable roots removed by [test hooks](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 26–37. Check byte preservation on rejection and [deep equality](https://nodejs.org/api/assert.html#assertdeepstrictequalactual-expected-message) of links on success.
- Lines 38–53. Exercise malformed [command arguments](https://nodejs.org/api/util.html#utilparseargsconfig) and confirm the failing gate remains visible.
- Lines 54–66. Exercise malformed [JSON Lines](https://jsonlines.org/), duplicate identifiers and invalid arrays on reads and writes.
- Lines 67–79. A preexisting [exclusive lock](https://nodejs.org/docs/latest-v24.x/api/fs.html#file-system-flags) remains intact while readers see committed data. A subsequent add retains repeated criteria.
- Lines 80–89. Parse all 5,000 IDs through a pipe to catch [truncated output](https://nodejs.org/docs/latest-v24.x/api/process.html#processexitcode).
- Lines 90–97. Verify exact lookup beyond [safe integers](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger) and an astral character at the preview boundary.

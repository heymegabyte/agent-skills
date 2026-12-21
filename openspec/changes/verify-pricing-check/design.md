# Pricing evidence

- Preserve the tri-state policy from CHANGELOG pass 62 and the advisory fee policy. Calendar ages are inclusive at the configured cutoff.
- Count matching lines. Select the nearest annotation within three lines in either direction. Equidistant dates use the least favorable evidence.
- Read the top-level Markdown files in each catalog directory and shell files under scripts. Check declared agent aliases through the canonical sibling only.
- A valid date records the author's claim. No vendor amount is validated by this check.

## Section research

### bin/check-pricing.sh

- Lines 1–14. Preserve advisory reporting, fail early in strict shell mode and reserve exit 2 for bad input. [bash](https://man7.org/linux/man-pages/man1/bash.1.html).
- Lines 15–33. Consume separate or joined age values, disallow malformed and duplicate thresholds before conversion. [bash](https://man7.org/linux/man-pages/man1/bash.1.html).
- Lines 34–37. Resolve the script directory outside CDPATH and source the shared JSON helper. [SC2164](https://www.shellcheck.net/wiki/SC2164).
- Lines 38–43. Derive the calendar and report from one UTC timestamp. [rfc3339](https://www.rfc-editor.org/rfc/rfc3339).
- Lines 44–51. Isolate the standard library scanner from local Python module overrides. [cmdline](https://docs.python.org/3/using/cmdline.html).
- Lines 52–55. Match documented unit prices with a terminal word boundary. [re](https://docs.python.org/3/library/re.html).
- Lines 56–63. Keep processing fees and decimal monthly tiers separate from illustrative lines. [re](https://docs.python.org/3/library/re.html).
- Lines 64–66. Require the annotation word and a fixed-width date. [re](https://docs.python.org/3/library/re.html).
- Lines 67–72. Enumerate the direct documentation roots and require a numbered skill group. [pathlib](https://docs.python.org/3/library/pathlib.html).
- Lines 73–79. Treat unreadable directories and empty source groups as failures. [pathlib](https://docs.python.org/3/library/pathlib.html).
- Lines 80–87. Follow the canonical sibling inventory once and reject missing or linked targets. [pathlib](https://docs.python.org/3/library/pathlib.html).
- Lines 88–94. Search outwards by line distance with a maximum of three lines. [re](https://docs.python.org/3/library/re.html).
- Lines 95–101. Reject impossible calendar dates and future verification claims. [datetime](https://docs.python.org/3/library/datetime.html).
- Lines 102–106. Resolve equally close dates using the oldest age and distinguish missing dates. [datetime](https://docs.python.org/3/library/datetime.html).
- Lines 107–119. Require regular UTF-8 text and keep CRLF source line numbers stable. [pathlib](https://docs.python.org/3/library/pathlib.html).
- Lines 120–126. Evaluate price and advisory matches independently and keep the original path intact. [re](https://docs.python.org/3/library/re.html).
- Lines 127–129. Apply the inclusive threshold and keep the 80-character preview. [datetime](https://docs.python.org/3/library/datetime.html).
- Lines 130–137. Count valid historical annotations for advisory fees without failing the check. [datetime](https://docs.python.org/3/library/datetime.html).
- Lines 138–144. Send scan errors to stderr before any successful payload is emitted. [sys](https://docs.python.org/3/library/sys.html).
- Lines 145–148. Retain the existing JSON summary fields and stale exit semantics. [json](https://docs.python.org/3/library/json.html).
- Lines 149–153. Encode paths and preview strings as JSON values. [rfc8259](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 154–161. Report missing, invalid and stale evidence with the source location on stderr. [sys](https://docs.python.org/3/library/sys.html).
- Lines 162–167. Print undated advisory locations and propagate only the stale result. [sys](https://docs.python.org/3/library/sys.html).

### tests/pricing-check.test.mjs

- Lines 1–15. Exercise the committed shell entry point through the built-in runner. [test](https://nodejs.org/api/test.html).
- Lines 16–24. Allocate and clean an isolated repository fixture with both shell files. [fs](https://nodejs.org/api/fs.html).
- Lines 25–41. Freeze the shared clock only inside the fixture and create the full source surface. [fs](https://nodejs.org/api/fs.html).
- Lines 42–48. Exercise the system Bash from an unrelated directory with a non-UTC timezone. [child_process](https://nodejs.org/api/child_process.html).
- Lines 49–58. Compare the shell status to the parsed envelope and expected result. [assert](https://nodejs.org/api/assert.html).
- Lines 59–61. Derive dates from the same fixed UTC instant. [rfc3339](https://www.rfc-editor.org/rfc/rfc3339).
- Lines 62–81. Exercise both flag forms, leading zeros, invalid input and the inclusive limit. [child_process](https://nodejs.org/api/child_process.html).
- Lines 82–95. Cover calendar errors, future annotations, same-line precedence and tie resolution. [datetime](https://docs.python.org/3/library/datetime.html).
- Lines 96–114. Verify Unicode and quote escaping, path colons, CRLF and advisory counts. [rfc8259](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 115–134. Reject missing files, invalid bytes and empty source groups without a clean envelope. [fs](https://nodejs.org/api/fs.html).
- Lines 135–146. Verify the inclusive annotation radius and reject longer words containing the marker. [re](https://docs.python.org/3/library/re.html).
- Lines 147–157. Reject out-of-tree and missing alias targets and embedded NUL bytes. [fs](https://nodejs.org/api/fs.html).

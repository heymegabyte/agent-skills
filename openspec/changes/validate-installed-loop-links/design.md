# Installed document validation

## Decision

- Follow the manifest consumed by bin/sync-run-the-loop.mjs. New projects get shared documents and template seeds together. Project-owned names reserve space but do not guarantee a file exists.
- Keep the README link that works after installation. Its destination is absent from the source template directory by design. A temporary installation checks the actual bytes.
- Check Markdown and the optional index together. Catch malformed URLs and unreadable files individually. Keep the existing inline Markdown subset and legacy root placeholders.
- The check does not fetch remote URLs, validate anchor IDs or implement the entire CommonMark grammar. Automated catalog checks cannot establish the accuracy of every linked document.

### scripts/validate-skills.sh

- Lines 1–12. Run the embedded Python from standard input without writing bytecode. [docs.python.org](https://docs.python.org/3/using/cmdline.html).
- Lines 13–22. Load the shared release parser relative to the script and collect failures. [docs.python.org](https://docs.python.org/3/library/sys.html).
- Lines 23–29. Index reference stems from numbered directories. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 30–45. Visit alias entry points and check their resolved repository boundary. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 46–58. Keep fence character and minimum length when masking samples. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/#fenced-code-blocks).
- Lines 59–60. Preserve code-formatted labels while ignoring inline code samples. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/#code-spans).
- Lines 61–64. Recognize ordinary and angle-delimited destinations with optional titles. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/#links).
- Lines 65–77. Validate the decoded manifest shape and fixed installation layout. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 78–91. Use ASCII filenames and reject name collisions across ownership categories. [docs.python.org](https://docs.python.org/3/library/re.html).
- Lines 92–101. Require regular source files before admitting a sibling name. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 102–111. Visit the optional index and required router documents once. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 112–123. Report unreadable documents independently and retain numbered reference checks. [docs.python.org](https://docs.python.org/3/library/re.html).
- Lines 124–137. Check metadata and size before skipping duplicate alias bodies. [agentskills.io](https://agentskills.io/specification).
- Lines 138–147. Split the URL before strict path decoding and reject embedded nulls. [docs.python.org](https://docs.python.org/3/library/urllib.parse.html).
- Lines 148–152. Require an installed sibling and reject source directory traversal. [docs.python.org](https://docs.python.org/3/library/os.path.html).
- Lines 153–164. Retain the ordinary repository boundary and surface invalid destinations. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 165–173. Return one failure status with individual diagnostics on standard error. [docs.python.org](https://docs.python.org/3/library/sys.html).
- Lines 174–184. Retain the explicit archive mode and use the checked out revision for instruction verification. [git-scm.com](https://git-scm.com/docs/git-rev-parse).

### tests/validate-skills.test.mjs

- Lines 1–17. Resolve the validator from the test module URL. [nodejs.org](https://nodejs.org/api/url.html).
- Lines 18–23. Use the actual Git metadata path for linked worktrees. [git-scm.com](https://git-scm.com/docs/git-rev-parse).
- Lines 24–42. Register cleanup for temporary repositories and execute a fixture per case. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 43–52. Keep a missing link visible when its label uses code formatting. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/#code-spans).
- Lines 53–80. Distinguish literal code from destinations, encoded names and titles. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/#links).
- Lines 81–90. Exercise missing aliases and unclosed headers together. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 91–105. Keep generated length exemptions separate from reference checks. [agentskills.io](https://agentskills.io/specification).
- Lines 106–130. Check query and fragment removal for shared-to-template links. [docs.python.org](https://docs.python.org/3/library/urllib.parse.html).
- Lines 131–152. Install into a blank temporary project twice and verify notes survive. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 153–162. Verify that public aliases resolve to the corresponding numbered directories. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 163–171. Validate portable names separately from canonical headers. [agentskills.io](https://agentskills.io/specification).
- Lines 172–181. Exercise archive validation without Git information. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 182–207. Reject duplicate and malformed mappings and invalid field types. [yaml.org](https://yaml.org/spec/1.2.2/).
- Lines 208–220. Retain Unicode boundary, multiline and extension cases. [agentskills.io](https://agentskills.io/specification).
- Lines 221–229. Exercise the same ownership groups and layout as the installer. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 230–248. Test source-only files, undeclared notes, missing siblings and encoded filenames. [nodejs.org](https://nodejs.org/api/path.html).
- Lines 249–263. Require specific diagnostics for invalid JSON, collisions and missing assets. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 264–274. Verify unmatched brackets and nulls cannot mask later failures. [docs.python.org](https://docs.python.org/3/library/urllib.parse.html).
- Lines 275–287. Exercise query, fragment and decoding behavior in the index. [docs.python.org](https://docs.python.org/3/library/urllib.parse.html).
- Lines 288–300. Combine invalid UTF-8, a dangling link and a directory suffix to verify diagnostic isolation. [nodejs.org](https://nodejs.org/api/fs.html).

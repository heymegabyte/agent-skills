# Derived search and run state

- Git, selected repository documents and private run summaries remain authoritative. Search is a derived local snapshot. The original pattern set and 300,000-byte ceiling remain in place. Ignore symlinks, hard-linked files, directories and special files.
- Build a private SQLite database beside the destination and run the FTS integrity check before publication. Existing readers retain their old file. The first publication requires hard links. Later refreshes use same-filesystem replacement.
- Refuse redirected paths, other database schemas and transaction sidecars. Open only closed snapshots through a read-only immutable URI. Rebuild a legacy database before relying on the new file permissions.
- Compare identity, size and nanosecond modification and change timestamps. Reading the prior snapshot can change its access time. A simulated metadata change reproduced that false alarm.
- Read evidence with bounded descriptors and reject duplicate JSON keys. Redact before encoding. Use private temporary reports. These checks assume a trusted host and cannot exclude all concurrent parent-directory changes or detect every possible credential.
- The checkout rehearsal selected exactly the same Markdown paths as an independent inventory. Four CLI queries returned ranked results. The second build preserved the count. All fixture operations used temporary homes and local remotes.

## Section review

### control-plane/fleet.py

- Lines 1–32. Locate repository and fleet paths independently of the current working directory. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 33–56. Check file identity and size while bounding reads without following final links. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 57–72. Require unique object fields and convert excessive nesting to a controlled input error. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 73–115. Keep receipt sources scoped and project only explicit counter fields. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 116–139. Check native exit labels and counts before releasing aggregates. [docs.python.org](https://docs.python.org/3/library/re.html).
- Lines 140–178. Limit exported provenance and bind graph receipts to the expected run. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 179–189. Select exactly one approved repository from the canonical manifest. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 190–209. Keep GitHub requests as explicit arguments with bounded process time. [cli.github.com](https://cli.github.com/manual/gh_api).
- Lines 210–232. Scrub credentials and structured authorization fields before JSON encoding. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 233–245. Exclude private tool invocations and failure details from public summaries. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 246–260. Stage owner-only reports beside the destination before replacing it. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 261–349. Keep timeline and observed compute fields in the run summary. [docs.github.com](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-commands).
- Lines 350–405. Separate missing receipts from zero observations and distinguish provider counters. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 406–456. Include observed exit codes, verification notes and publication links in summary output. [docs.github.com](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-commands).
- Lines 457–480. Read terminal state and admission records under the same input limits. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 481–498. Match checkout, model and task identity before accepting graph evidence. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 499–508. Open the mutation lease without truncating an existing file. [docs.python.org](https://docs.python.org/3/library/fcntl.html).
- Lines 509–543. Validate runtime and GitHub identifiers before deriving local paths. [docs.github.com](https://docs.github.com/en/actions/reference/workflows-and-actions/variables).
- Lines 544–586. Keep durable run identity and graph dispatch identity separate. [docs.python.org](https://docs.python.org/3/library/uuid.html).
- Lines 587–605. Acquire a bounded repository lease and prepare an isolated detached checkout. [git-scm.com](https://git-scm.com/docs/git-worktree).
- Lines 606–627. Carry the turn deadline and selected workspace into child context. [docs.python.org](https://docs.python.org/3/library/time.html).
- Lines 628–655. Keep workflow guidance distinct from bounded context and restrict report output. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 656–699. Route scheduled and native agent commands through distinct launchers. [docs.openclaw.ai](https://docs.openclaw.ai/cli/agent).
- Lines 700–717. Signal the process group and record uncertain terminal state on timeout. [docs.python.org](https://docs.python.org/3/library/signal.html).
- Lines 718–743. Check compute traces and completion reports before projecting their values. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 744–788. Retain incomplete coordinator evidence before ending the attempt. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 789–813. Verify a returned graph bundle against a separate checkout. [git-scm.com](https://git-scm.com/docs/git-worktree).
- Lines 814–840. Record changed paths as NUL-delimited output and preserve failed command evidence. [git-scm.com](https://git-scm.com/docs/git-diff).
- Lines 841–852. Withhold publication for failed checks, dirty files or an empty outcome. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 853–863. Require the candidate to descend from the recorded base before publication. [git-scm.com](https://git-scm.com/docs/git-merge-base).
- Lines 864–872. Confirm the exact remote main object before marking publication verified. [git-scm.com](https://git-scm.com/docs/git-ls-remote).
- Lines 873–894. Recheck worktree state and preserve submodule checkouts for inspection. [git-scm.com](https://git-scm.com/docs/git-worktree).
- Lines 895–918. Use a scrubbed error category to fingerprint failures and select recovery guidance. [docs.python.org](https://docs.python.org/3/library/hashlib.html).
- Lines 919–936. Persist reports before appending the runner summary. [docs.github.com](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-commands).
- Lines 937–962. Prune linked or generated trees and propagate traversal failures. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 963–987. Keep project, summary and documentation discovery within selected roots. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 988–1003. Reject SQLite sidecars and unexpected file ownership while ignoring access time. [www.sqlite.org](https://www.sqlite.org/tempfiles.html).
- Lines 1004–1009. Encode special path characters and open completed snapshots without creating files. [www.sqlite.org](https://www.sqlite.org/uri.html).
- Lines 1010–1031. Validate the previous FTS schema before staging replacement data. [docs.python.org](https://docs.python.org/3/library/sqlite3.html).
- Lines 1032–1061. Commit and close staged content before publishing the count and database. [www.sqlite.org](https://www.sqlite.org/lang_transaction.html).
- Lines 1062–1078. Quote phrase tokens and return deterministic ranked snippets under the result limit. [www.sqlite.org](https://www.sqlite.org/fts5.html).
- Lines 1079–1111. Preserve run, graph dispatch, index and search command interfaces. [docs.python.org](https://docs.python.org/3/library/argparse.html).

### tests/fleet-search.test.py

- Lines 1–30. Build a disposable catalog in a path containing URI delimiters. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 31–36. Capture and parse the actual indexing receipt. [docs.python.org](https://docs.python.org/3/library/contextlib.html).
- Lines 37–46. Exclude linked sources and redirected project directories. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 47–53. Skip invalid file types while retaining valid siblings. [docs.python.org](https://docs.python.org/3/library/stat.html).
- Lines 54–57. Prove a first search creates no database. [www.sqlite.org](https://www.sqlite.org/uri.html).
- Lines 58–66. Verify private permissions and absence of removed content in a fresh file. [docs.python.org](https://docs.python.org/3/library/sqlite3.html).
- Lines 67–81. Inject a manifest failure before initial publication and during refresh. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 82–92. Check that a linked database cannot be queried or overwritten. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 93–104. Protect a colliding report temporary path and test escaped credentials. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 105–122. Reject boolean schema versions, nested data and repeated fields. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 123–130. Preserve an unrelated database even with a same-named table. [docs.python.org](https://docs.python.org/3/library/sqlite3.html).
- Lines 131–141. Leave an existing write-ahead log and its database untouched. [www.sqlite.org](https://www.sqlite.org/tempfiles.html).
- Lines 142–159. Exercise indexed project scopes and literal search syntax. [www.sqlite.org](https://www.sqlite.org/fts5.html).
- Lines 160–163. Verify nested authorization keys are redacted. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 164–173. Reject linked terminal markers and duplicate checkout fields. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 174–184. Confirm lease acquisition preserves file contents and declines symlinks. [docs.python.org](https://docs.python.org/3/library/fcntl.html).
- Lines 185–193. Reject invalid identifiers before creating log directories. [docs.github.com](https://docs.github.com/en/actions/reference/workflows-and-actions/variables).
- Lines 194–203. Hold an old reader open through a successful refresh. [www.sqlite.org](https://www.sqlite.org/uri.html).
- Lines 204–228. Simulate changed access time while preserving content identity. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).

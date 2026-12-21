# Fleet context evidence

## Decision

- Keep report validation separate from the fleet publication decision. Preserve numeric exit codes including intentional nonzero exits. Do not infer passing tests from missing data.
- Reject overlong test and deployment fields to avoid reporting a shortened command or URL. Address validation checks syntax and forbids embedded credentials. It does not prove deployment or reachability.
- Use the managed logs and worktrees under the configured local root. Directory descriptors protect the selected children against link traversal. The root itself remains an operator input.
- Inspect metadata first, then decode the newest valid matching receipts until the limit is reached. Bound each read to the observed file size and skip replaced entries.
- Match retained paths to the fleet's run ID grammar including verification siblings. These paths remain advisory. Use Git to establish actual worktree state.
- The child environment filter removes named control channels. Callers remain responsible for unrelated secrets and credential scoping.

## Verification

- Negative controls reproduced linked history failures, duplicate records, active run leakage, ambiguous deployment addresses, silent truncation and a release classified as a lease.
- The contract suite checks a replaced inode, a named pipe, tied modification times and unreadable history. The twelve-record fixture decodes only three reports.
- Run the fleet integration suite against its temporary Git remotes. No hosted workflows or production deployments are needed for these local contracts.

### control-plane/run_context.py

- Lines 1–10. Use descriptor-relative operating system calls for optional history. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 11–16. Exclude workflow command file channels. [docs.github.com](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-commands).
- Lines 17–26. Exclude runtime credentials, identity endpoints and runner URLs. [docs.github.com](https://docs.github.com/en/actions/concepts/security/openid-connect).
- Lines 27–31. Return a separate child environment. [docs.github.com](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets).
- Lines 32–41. Validate the report object and explicit completion states. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 42–53. Bound report arrays and strings. [docs.python.org](https://docs.python.org/3/library/stdtypes.html).
- Lines 54–61. Reject invalid test field types and lengths. [docs.python.org](https://docs.python.org/3/library/stdtypes.html).
- Lines 62–71. Keep exit values interoperable with JavaScript integers. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/MAX_SAFE_INTEGER).
- Lines 72–79. Validate optional deployment evidence before parsing. [docs.python.org](https://docs.python.org/3/library/urllib.parse.html).
- Lines 80–97. Require an HTTP authority and reject credentials and invalid escapes. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc3986.html).
- Lines 98–112. Project selected RTK observations from receipt arrays. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 113–123. Exclude unsafe or negative counters and limit observation count. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/MAX_SAFE_INTEGER).
- Lines 124–130. Require two literal repository components. [docs.python.org](https://docs.python.org/3/library/re.html).
- Lines 131–139. Close local directory descriptors through all return paths. [docs.python.org](https://docs.python.org/3/library/contextlib.html).
- Lines 140–150. Reject duplicate fields and nonstandard numeric constants. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 151–162. Open without blocking or following final links and compare metadata. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 163–173. Reject unstable reads and changed file identities. [docs.python.org](https://docs.python.org/3/library/stat.html).
- Lines 174–185. Retain bounded project fields and counters. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 186–201. Rank regular single-link files within the receipt size limit. [docs.python.org](https://docs.python.org/3/library/stat.html).
- Lines 202–219. Decode newest candidates first and skip invalid entries. [docs.python.org](https://docs.python.org/3/library/heapq.html).
- Lines 220–230. Exclude current and unrelated checkout directories. [git-scm.com](https://git-scm.com/docs/git-worktree).
- Lines 231–244. Inspect actual directories without following aliases and limit retained hints. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 245–262. Assemble the bounded handoff while retaining authority warnings. [docs.python.org](https://docs.python.org/3/library/stdtypes.html).
- Lines 263–278. Read managed guidance with a fallback for absent policy. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 279–295. Use a distinct lease word when assigning failure categories. [docs.python.org](https://docs.python.org/3/library/re.html).

### control-plane/tests/test_run_contract.py

- Lines 1–14. Import the local contract and link helpers. [docs.python.org](https://docs.python.org/3/library/importlib.html).
- Lines 15–29. Compare managed routing guidance and fallback behavior. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 30–43. Exercise report shape and optional deployment data. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 44–51. Check boolean and unsafe numeric exit controls. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/MAX_SAFE_INTEGER).
- Lines 52–57. Remove workflow command files from the child. [docs.github.com](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-commands).
- Lines 58–71. Separate matching and foreign project receipts. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 72–110. Test counter projection and omitted private payloads. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 111–130. Verify new links preserve existing owner content. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 131–141. Parse workflow shell blocks without executing them. [docs.github.com](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax).
- Lines 142–161. Create a disposable run tree and receipt factory. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 162–172. Test active, linked and similarly named worktrees. [git-scm.com](https://git-scm.com/docs/git-worktree).
- Lines 173–188. Reject linked receipt files and directory aliases. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 189–196. Handle deeply nested and ambiguous JSON without losing earlier runs. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 197–202. Order tied timestamps deterministically and honor zero limit. [docs.python.org](https://docs.python.org/3/library/heapq.html).
- Lines 203–212. Exclude named pipes and avoid unnecessary decoding. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 213–221. Check verified siblings and invalid repository shapes. [docs.python.org](https://docs.python.org/3/library/re.html).
- Lines 222–243. Exercise malformed URL authorities, escapes and evidence limits. [docs.python.org](https://docs.python.org/3/library/urllib.parse.html).
- Lines 244–259. Replace a receipt after ranking to verify identity checks. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 260–268. Check runner environment boundaries and error labels. [docs.github.com](https://docs.github.com/en/actions/reference/workflows-and-actions/variables).

# Antigravity hook event checks

## Decision

Use the documented event name by default and preserve explicit legacy aliases. Keep counters in worktree metadata and hash the conversation identifier into filenames. The existing worktree advance permit remains shared. A proposed tool call records activity only. This hook cannot prove the tool succeeded.

Offline tests exercise child processes and disposable Git repositories. The checks cover sequential lifecycle events. Concurrent writes in the same conversation and live provider delivery remain unverified.

## Section research

### bin/antigravity-hook.mjs

- Lines 1–14. Treat this executable as a local lifecycle adapter. [hook protocol](https://antigravity.google/docs/hooks), [process](https://nodejs.org/api/process.html).
- Lines 15–20. Require a positive integral target and keep stop and report expiry windows distinct. [safe integers](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger), [timestamp](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/now).
- Lines 21–28. Decode one object and ignore malformed input. [JSON parsing](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse), [JSON](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 29–36. Map native hook names and choose a declared workspace or the caller directory. [hook protocol](https://antigravity.google/docs/hooks), [process](https://nodejs.org/api/process.html).
- Lines 37–54. Resolve a gitfile relative to its checkout and avoid global fallback state. [repository layout](https://git-scm.com/docs/gitrepository-layout), [path resolution](https://nodejs.org/api/path.html), [worktrees](https://git-scm.com/docs/git-worktree).
- Lines 55–62. Keep local counters scoped by conversation and retain conversationless filenames. [hook protocol](https://antigravity.google/docs/hooks), [hashing](https://nodejs.org/api/crypto.html).
- Lines 63–74. Validate both timestamps and counts before reuse. [safe integers](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger), [timestamp](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/now).
- Lines 75–92. Record activity without extending the previous stop lifetime. [filesystem](https://nodejs.org/docs/latest-v24.x/api/fs.html), [hook protocol](https://antigravity.google/docs/hooks).
- Lines 93–112. Inspect active checklist files for open task markers. [filesystem](https://nodejs.org/docs/latest-v24.x/api/fs.html), [GFM task items](https://github.github.com/gfm/).
- Lines 113–125. Preserve the project library inventory and SDK entry. [manifest](https://docs.npmjs.com/cli/v11/configuring-npm/package-json).
- Lines 126–141. Count TypeScript and TSX paths while excluding build outputs. [filesystem](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 142–157. Read the project identity and inspect conventional package paths. [manifest](https://docs.npmjs.com/cli/v11/configuring-npm/package-json), [JSON parsing](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse).
- Lines 158–178. Apply the existing per-package file thresholds only to the matching workspace. [filesystem](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 179–196. Check the expected upstream implementation and test files. [filesystem](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 197–214. Aggregate depth and explorer evidence into the local result. [JSON](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 215–229. Require named tool proposals and resolve relative edit targets. [hook protocol](https://antigravity.google/docs/hooks), [path resolution](https://nodejs.org/api/path.html).
- Lines 230–248. Compare the projected checklist and the current task markers. [GFM task items](https://github.github.com/gfm/).
- Lines 249–264. Return the documented denial value on invalid task transitions. [hook protocol](https://antigravity.google/docs/hooks).
- Lines 265–296. Keep edit tracking and checklist consumption in the same conversation. [hook protocol](https://antigravity.google/docs/hooks), [filesystem](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 297–305. Return denial before granting tool activity. [hook protocol](https://antigravity.google/docs/hooks).
- Lines 306–317. Reuse only recent report counts with one shared lifetime. [timestamp](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/now), [safe integers](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger).
- Lines 318–349. Preserve confirmation decisions and register activity only on the ordinary allow path. [hook protocol](https://antigravity.google/docs/hooks).
- Lines 350–363. End progress on terminal interruptions without returning a continuation. [hook protocol](https://antigravity.google/docs/hooks).
- Lines 364–379. Consume one recent completion report and clear the corresponding sequence. [filesystem](https://nodejs.org/docs/latest-v24.x/api/fs.html), [timestamp](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/now).
- Lines 380–405. Request NUL-delimited records with explicit untracked paths and match transient paths exactly. [Git status](https://git-scm.com/docs/git-status), [subprocess](https://nodejs.org/api/child_process.html).
- Lines 406–429. Keep package evidence and continuation reasons together. [hook protocol](https://antigravity.google/docs/hooks).
- Lines 430–456. Review project-specific round ledger checks and missing-ledger behavior. [JSON parsing](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse), [hook protocol](https://antigravity.google/docs/hooks).
- Lines 457–480. Inspect completion and remaining counts in the second ledger. [JSON](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 481–492. Preserve the explicit advance permit for unfinished checklists. [filesystem](https://nodejs.org/docs/latest-v24.x/api/fs.html), [GFM task items](https://github.github.com/gfm/).
- Lines 493–509. Hold repeated empty stop attempts and reject invalid activity counts. [safe integers](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger), [hook protocol](https://antigravity.google/docs/hooks).
- Lines 510–523. Persist intermediate counts and return the requested next action. [filesystem](https://nodejs.org/docs/latest-v24.x/api/fs.html), [hook protocol](https://antigravity.google/docs/hooks).
- Lines 524–541. Clear state after success or failed status inspection and honor terminal decisions. [filesystem](https://nodejs.org/docs/latest-v24.x/api/fs.html), [hook protocol](https://antigravity.google/docs/hooks).
- Lines 542–549. Return a neutral response to unsupported events. [hook protocol](https://antigravity.google/docs/hooks).

### tests/antigravity-hook-results.test.mjs

- Lines 1–12. Define native event fixtures and use the same Node runtime as the test runner. [hook protocol](https://antigravity.google/docs/hooks), [test runner](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 13–21. Scope each temporary home and Git configuration to its own fixture. [temporary paths](https://nodejs.org/api/os.html), [filesystem](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 22–36. Run bounded child processes with explicit input and an empty Git template. [subprocess](https://nodejs.org/api/child_process.html), [Git initialization](https://git-scm.com/docs/git-init).
- Lines 37–48. Verify legacy and native routing together and exclude unrelated lifecycle events. [hook protocol](https://antigravity.google/docs/hooks), [strict assertions](https://nodejs.org/api/assert.html).
- Lines 49–60. Compare state bytes before and after malformed inputs and denied activity. [JSON parsing](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse), [strict assertions](https://nodejs.org/api/assert.html).
- Lines 61–73. Exercise invalid targets, expired counts, future timestamps and normal recovery. [safe integers](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger), [timestamp](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/now).
- Lines 74–86. Verify independent conversation counters and one-use completion reports. [hook protocol](https://antigravity.google/docs/hooks).
- Lines 87–96. Distinguish an exact transient filename from a neighbor with the same prefix. [Git status](https://git-scm.com/docs/git-status).
- Lines 97–107. Exercise relative gitfiles and cancellation cleanup. [repository layout](https://git-scm.com/docs/gitrepository-layout), [hook protocol](https://antigravity.google/docs/hooks).
- Lines 108–122. Check relative checklist edits, conversation boundaries and consumption. [path resolution](https://nodejs.org/api/path.html), [GFM task items](https://github.github.com/gfm/), [hook protocol](https://antigravity.google/docs/hooks).

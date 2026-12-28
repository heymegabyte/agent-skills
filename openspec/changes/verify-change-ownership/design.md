# Per-change ownership transitions

## Decision

Use a temporary directory beside the record to serialize local writers. Keep the existing exclusive claim creation. Publish replacement records by renaming a completed file from that directory. On interrupted execution, inspect the guard and active writer before manual recovery. There is no automatic lease expiry.

This is a shared local directory protocol. Separate worktrees and remote filesystems require external coordination.

## Section research

### bin/change-ownership.ts

- Lines 1–8. Preserve exclusive creation for the initial claim. [Node file flags](https://nodejs.org/api/fs.html).
- Lines 9–17. Usage documents separate refusal and record error codes. [Process status](https://nodejs.org/api/process.html).
- Lines 18–26. Keep the timestamp and optional transfer note together. [Types](https://www.typescriptlang.org/docs/handbook/2/narrowing.html).
- Lines 27–38. Model an active record and retain its initial note. Release removes the record. [Filesystem](https://nodejs.org/api/fs.html).
- Lines 39–43. Throw after assigning a status to unwind cleanup and drain output. [Exit behavior](https://nodejs.org/api/process.html).
- Lines 44–54. Separate positionals and reject duplicate or unknown keys. [Arguments](https://nodejs.org/api/process.html).
- Lines 55–68. Distinguish boolean JSON output from options requiring values. [Narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html).
- Lines 69–79. Require a direct active directory before constructing a record path. [Path semantics](https://nodejs.org/api/path.html).
- Lines 80–91. Validate parsed identity and state and supply missing history for early session records. [JSON parsing](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse).
- Lines 92–100. Treat only missing files as absent and preserve list parsing. [Read behavior](https://nodejs.org/api/fs.html).
- Lines 101–117. Store the initial note, owner and metadata on first acquisition. [File writing](https://nodejs.org/api/fs.html).
- Lines 118–132. Distinguish an existing owner from other failures. Preserve idempotent retries. [Exclusive flags](https://nodejs.org/api/fs.html).
- Lines 133–144. Verify the owner under the guard before removal. [Removal](https://nodejs.org/api/fs.html).
- Lines 145–161. Bind the recorded predecessor to the current instance before appending history. [Narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html).
- Lines 162–168. Publish the completed replacement on the same filesystem. [Atomic rename](https://man7.org/linux/man-pages/man2/rename.2.html).
- Lines 169–178. Keep structured and human output and allow writes to finish naturally. [Standard output](https://nodejs.org/api/process.html).
- Lines 179–189. Enumerate direct directories and skip archived changes. [Directory entries](https://nodejs.org/api/fs.html).
- Lines 190–198. Return after listing so piped reports can flush. [Exit status](https://nodejs.org/api/process.html).
- Lines 199–207. Acquire a separate guard for each record. Retry only an existing guard. [Directory creation](https://man7.org/linux/man-pages/man2/mkdir.2.html).
- Lines 208–212. Limit contention retries to one hundred short CLI waits. [Timed wait](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Atomics/wait).
- Lines 213–219. Remove only owned temporary state on normal and exceptional returns. [Finally](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/try...catch).
- Lines 220–234. Route all three mutations through the guard while preserving read commands. [CLI arguments](https://nodejs.org/api/process.html).
- Lines 235–240. Preserve specific exit codes and render a single diagnostic for unexpected errors. [Node process](https://nodejs.org/api/process.html).

### tests/change-ownership.test.mjs

- Lines 1–9. Exercise the CLI through the current Node executable. [Child processes](https://nodejs.org/api/child_process.html).
- Lines 10–18. Create isolated roots and clean each fixture after its test. [Test lifecycle](https://nodejs.org/api/test.html).
- Lines 19–28. Verify malformed arguments yield usage errors before writes. [Strict assertions](https://nodejs.org/api/assert.html).
- Lines 29–39. Compare the preserved record and confirm older minimal claims support handoff. [Deep equality](https://nodejs.org/api/assert.html).
- Lines 40–48. Force persistent contention and verify guard ownership. [Directory creation](https://man7.org/linux/man-pages/man2/mkdir.2.html).
- Lines 49–60. A hard link preserves the original file across rename and exposes direct truncation. [Rename semantics](https://man7.org/linux/man-pages/man2/rename.2.html).
- Lines 61–71. Run independent successors concurrently and check both statuses and the final owner. [Async execution](https://nodejs.org/api/child_process.html).

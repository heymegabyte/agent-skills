## Decision

Keep the existing builder and use its structural path handling for uncertain changes. A period in the pending set means the plugin root must be rescanned. The fallback follows real directories so a marker or first nested file can appear after startup. Confidence is 0.95 for the tested local filesystem.

## Section review

### mcp-servers/skills-gateway-mcp/mcp-server/src/watcher.ts

- Lines 1–18 document the limits of [filesystem notifications](https://nodejs.org/docs/latest-v24.x/api/fs.html#caveats) and the full scan policy.
- Lines 19–43 keep the caller responsible for index state and [watch persistence](https://nodejs.org/docs/latest-v24.x/api/fs.html#fswatchfilename-options-listener).
- Lines 44–52 expose pending paths, synchronous flush and idempotent [watch closure](https://nodejs.org/api/fs.html#watcherclose).
- Lines 53–71 normalize [relative paths](https://nodejs.org/api/path.html#pathrelativefrom-to) before checking the final component so dotted parents remain visible.
- Lines 72–89 traverse [directory entries](https://nodejs.org/api/fs.html#direntisdirectory) including empty directories under admitted trees. Exclude hidden paths and symbolic links.
- Lines 90–112 use a [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set) for unique paths and a [map](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map) for active subscriptions.
- Lines 113–130 read the latest index once per flush and renew fallback watches on structural changes because [directory replacements can change inodes](https://nodejs.org/api/fs.html#inodes).
- Lines 131–145 fold [missing filenames](https://nodejs.org/docs/latest-v24.x/api/fs.html#filename-argument) into one root event. [Unref the timer](https://nodejs.org/api/timers.html#timeoutunref) to allow shutdown.
- Lines 146–154 retire the handle before [closing it](https://nodejs.org/api/fs.html#watcherclose) to suppress late notifications.
- Lines 155–173 distinguish dotted directory renames from temporary files using [lstat](https://nodejs.org/api/fs.html#fslstatsyncpath-options) and indexed descendants.
- Lines 174–192 handle [watch errors](https://nodejs.org/api/fs.html#event-error) and degrade once if the recursive handle fails.
- Lines 193–215 refresh nonrecursive subscriptions after a full scan and report [directory enumeration failures](https://nodejs.org/api/fs.html#fsreaddirsyncpath-options).
- Lines 216–228 cancel [scheduled callbacks](https://nodejs.org/api/timers.html#cleartimeouttimeout) and close every registered handle on shutdown.

### mcp-servers/skills-gateway-mcp/mcp-server/src/watcher.test.ts

- Lines 1–28 combine native filesystem integration with [test-scoped mocks](https://nodejs.org/api/test.html#mocking) for platform-specific failures.
- Lines 29–39 isolate fixtures under the [system temporary directory](https://nodejs.org/api/os.html#ostmpdir).
- Lines 40–50 use a [monotonic deadline](https://nodejs.org/api/perf_hooks.html#performancenow) and explicitly fail on expiry.
- Lines 51–72 cover [path normalization](https://nodejs.org/api/path.html#pathnormalizepath), null events and ignored trees.
- Lines 73–94 verify additions preserve unrelated object [identity](https://nodejs.org/api/assert.html#assertstrictequalactual-expected-message).
- Lines 95–125 exercise [modifications](https://nodejs.org/api/fs.html#fswritefilesyncfile-data-options) and [deletions](https://nodejs.org/api/fs.html#fsunlinksyncpath).
- Lines 126–151 separate no-op updates from [directory creation](https://nodejs.org/api/fs.html#fsmkdirsyncpath-options) that requires discovery.
- Lines 152–169 check digest repeatability and a size mutation using [strict assertions](https://nodejs.org/api/assert.html).
- Lines 170–208 allow either queued or published changes because [timer timing varies](https://nodejs.org/api/timers.html#settimeoutcallback-delay-args).
- Lines 209–255 require a successful [file watch](https://nodejs.org/api/fs.html#fswatchfilename-options-listener) round trip before edit and delete assertions.
- Lines 256–281 verify repeated [closure](https://nodejs.org/api/fs.html#watcherclose) leaves no publications or queued paths.
- Lines 282–316 verify [file renames](https://nodejs.org/api/fs.html#fsrenamesyncoldpath-newpath) retire old names and stale search terms.
- Lines 317–351 verify [directory moves](https://nodejs.org/api/fs.html#inodes) through the live view and full rebuild mode.
- Lines 352–393 test atomic replacement and a short burst against the [debounce interval](https://nodejs.org/api/timers.html#scheduling-timers).
- Lines 394–410 check the live [name map](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map) after an index swap.
- Lines 411–431 compare the remaining paths after marker removal using [deep equality](https://nodejs.org/api/assert.html#assertdeepstrictequalactual-expected-message).
- Lines 432–446 use [mock methods](https://nodejs.org/api/test.html#mocking) and [event emitters](https://nodejs.org/api/events.html#emitteremiteventname-args) while retaining real file reads.
- Lines 447–475 cover two [unnamed events](https://nodejs.org/api/fs.html#filename-argument), a full rebuild and late events after closure.
- Lines 476–512 force nonrecursive mode and verify [directory discovery](https://nodejs.org/api/fs.html#direntisdirectory), nested edits, ignored dependencies and retirement.
- Lines 513–525 remove the root before startup to reproduce [missing paths](https://nodejs.org/api/errors.html#common-system-errors).
- Lines 526–553 simulate an asynchronous [error event](https://nodejs.org/api/events.html#error-events) and confirm only replacement handles can queue more edits.

## Evidence and limits

The first three regression cases failed before the fix. The Node 24 build, 56 local tests and 23 stdio cases passed after the change. The tests simulate nonrecursive mode and asynchronous failures. Network mounts, platform-specific event loss and exhausted watch limits remain unverified. Fallback uses additional handles and rescans the admitted directories on structural changes.

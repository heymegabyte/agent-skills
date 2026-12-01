## Why

RTK 1.2.1 proposes a rewrite for `git status --porcelain=v1 -z`. The OpenCode hook also proposes this rewrite after warning that it could not parse the installed OpenCode permissions. The selected OpenCode plugin consumes its JSON stdout independently of that warning. Automatic deployment of this path needs exact-output and authorization controls before the fleet canary.

## What Changes

- Qualify the pinned native interception path in each supported harness and keep one owner for interception per execution path.
- Preserve structured output and the original harness permission decision, including when effective permissions cannot be determined.
- Preserve package-manager resolution, command arguments, working directory, and exit status.
- Gate canary promotion on real harness evidence for eligible commands, raw exceptions, and permission scopes.

## Impact

This is a prerequisite for activating automatic interception. It depends on a verified RTK binary and isolated harness profiles. Provider routes, credentials, scheduling, and configuration ownership remain as recorded in the fleet control plane.

### Measure adapter-owned recovery

The existing recovery CLI returns private artifact bytes without recording completed retrieval volume. The native interception owner will add a bounded private per-store journal for successful command-line retrievals, with a read-only aggregate. Retain only byte counts and count repeated reads individually. Preserve raw stdout, expired and missing errors, store ownership, and pruning. Direct file reads and failed or unrecorded retrievals remain outside the observed denominator. Test byte parity, aggregate isolation, permissions, and store cleanup.

### Aggregate retained adapter recovery

Extend the existing RTK metrics CLI to total explicitly selected private adapter recovery stores. Verify store ownership through the recovery reader, reject duplicate physical stores, and expose observed and unknown store counts alongside retrieval totals. Publish aggregate counts only. Keep this source separate from native RTK accounting and model usage.

### Target adapter recovery to a known marker

The live full-recovery canary presented more total tool bytes than the original search. Extend the existing adapter recovery command with an optional literal line selector for known markers. Preserve matching line bytes and order, leave complete recovery as the default, and record the bytes actually returned. Verify duplicate matches, CRLF and non-UTF-8 preservation, zero matches, and no scope change to the private store.

### Scheduled fallback denominator

The three retained scheduled records all identify DeepSeek HTTP fallback, while only one contains native CLI attempt counters. Preserve the existing counter-cohort metric and add a separate runtime observation for all uniquely matched compute entries. Verify older records contribute to the runtime count, ambiguous and foreign records do not, and missing Bash receipts remain unknown. Priority is medium for diagnosing scheduled coverage with mixed backend revisions.

### Provider usage for scheduled HTTP fallback

All three retained scheduled records report DeepSeek HTTP prompt, completion, and cache usage, yet the fleet metrics export omits it. Add a numeric aggregate for uniquely matched HTTP fallback records with one valid usage event. Keep missing usage explicit and leave shell coverage unknown when no adapter receipt exists. Verify the aggregate against the retained scheduled runs and cover malformed or ambiguous input with a focused test.

### Attribute observed read utilities

The scheduled Claude replay matched eight unqualified results to `sed`, `tail`, and `wc`, but live receipts group these under `other`. Add those fixed family names to the Claude and OpenCode observation paths and metrics allowlist. Preserve raw presentation, compound-command handling, and the exclusion of private arguments. Acceptance is family-specific volume in numeric receipts with no eligibility change.

### Attribute backend-only observations to their run

The fleet metrics counts nested shell observations without checking their run identity. Reuse the identity check already applied to backend attempt counters so foreign or duplicate compute entries cannot inflate shell coverage. The inspected retained Ubuntu reports with backend observations all have a matching compute identity. Keep receipt precedence and test mixed, foreign, duplicate, and missing identities.

The Markdown finalizer also renders backend-only observations from nested compute entries. Apply the same unique canonical run-ID check there, preserving the original adapter receipt display and overall runtime diagnostics. Replay the retained scheduled report to confirm valid backend evidence still appears.

### Prefer focused source reads in scheduled turns

The retained Megabyte.space schedule issued six unqualified `sed` reads in one iteration. The general RTK guidance reaches the scheduled prompt, but its source-inspection instructions give no concrete efficient read pattern. Put a short source-reading instruction in the scheduled prompt at its repository-inspection entry point. Test the rendered prompt alongside the existing raw-evidence and recall rules. This requires no caller schedule or permission change. Live adoption can be measured after the wrapper is promoted.

The fleet wrapper still had a separate command-family allowlist when exporting OpenCode receipts. Use the shared Python command-family list so the new read-utility counters survive the scheduled report. Verify that fixed labels retain their byte counts and arbitrary labels stay excluded.

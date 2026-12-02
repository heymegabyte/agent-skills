## Why

A timed-out or disconnected coordinator can retain a partial report without knowing whether the remote worker stopped. The protected admission receipt proves a graph query occurred. It provides no terminal observation. The existing generic retry guidance can obscure that distinction.

## Scope

Record a protected gateway terminal receipt after worker and graph endpoint teardown. Classify unsuccessful scheduled graph turns using that receipt, preserving the real coordinator exit and keeping the publication gate closed. Without an exact terminal receipt, report an indeterminate outcome and require reconciliation of the original run before another dispatch. This change adds the prerequisite for safe timeout handoff.

## Acceptance

A live or unmatched admission has no trusted terminal status. A completed host attempt exposes its recorded exit when available. Receipt absence, expiry, or publication error never proves a worker stopped or authorizes a replay.

## Why

A typo in check mode starts a rewrite. Stack matching can join separate lines. Rewriting arbitrary decoded files can corrupt binary data and modifying a hard link also changes its aliases.

## What changes

Reject unsupported flags, match within lines, skip nontext files and replace drifted files individually. Surface scan errors so an incomplete check cannot report success.

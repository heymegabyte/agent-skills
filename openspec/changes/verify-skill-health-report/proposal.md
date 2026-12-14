# Verify the skill health report

## Why

Splitting YAML on commas inflated trigger counts. The report also treated UTF-8 bytes as characters, dropped activation aliases and could truncate JSON on a pipe.

## What changes

Reuse the release parser to measure distinct triggers. Count Unicode code points, aggregate matching JSON records, stabilize ranking and allow the output stream to drain.

## Impact

The numbered skills report now requires the same Python 3 and PyYAML installation as catalog generation. Existing catalog output and report fields stay compatible. Review flags remain advisory.

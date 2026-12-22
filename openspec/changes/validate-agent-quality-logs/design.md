## Decisions

Require a printable agent name, explicit nonnegative safe integer token counts and a boolean correction flag. The example already contains all four fields. No repository producer relies on inferred values. Unknown metadata is ignored. Reject incomplete records before reporting any results.

Keep one counter object per name, preserve input order for equal counts and sort by run count. Retain the existing strict thresholds and rounded token average. Model labels are heuristic summaries and never trigger a model change.

Report physical line numbers without quoting data. Reject ambiguous arguments before opening a file. Preserve the historical default path for direct invocations and guard against following a substituted default symlink. Do not read logs during import.

## Limits

Agent names appear in the final report. Operators should supply public labels. Input files must be regular files, and memory still scales with the longest record and distinct name count.

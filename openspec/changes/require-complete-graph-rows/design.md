## Evidence

A disposable two-file index using Codebase Memory 0.12.1 returned search groups with file paths, names, labels, counts and explicit pagination flags. Trace tables used name and hop columns, optional test markers and exact totals on the parent result. A verified leaf had a real empty groups array.

## Decisions

- Validate the whole table before projecting selected rows. Match complete search counts and unique columns. Reject conflicting identities even across files.
- Keep empty trace tables distinct from invalid data. Only accept a complete trace with exact totals. Missing evidence must never authorize a narrower test selection.
- Check definition identity before following change dependencies. Keep the planner independently callable with the same validation.

## Limits

The provider reports indexed relationships within a bounded query. A valid response cannot establish runtime coverage or prove that dynamic dependencies are absent.

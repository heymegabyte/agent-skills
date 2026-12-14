## Why

A report with no paint metrics could return success. The script passed its viewport and throttling settings in the wrong argument and could silently compare different profiles or overwrite concurrent results.

## What Changes

- Require valid input, effective Lighthouse settings and both measured paint times before a pass.
- Preserve the two existing thresholds, six widths, dry run and five percent regression rule.
- Keep distinct records, compare compatible passing records and verify CLI outcomes using offline modules.

## Impact

The optional browser dependencies stay local to users running the audit. Previous unverified profiles cannot serve as baselines. This high-priority correction affects the validator only.

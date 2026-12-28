## Why

The date template normalizes impossible dates into different months, changes two-digit year values, accepts inconsistent weekday labels and silently returns invalid dates after overflow. Some documented style combinations throw. Half units round differently in the past and future.

## What changes

Validate calendar fields before applying time zones. Honor explicit formatting zones and compose compatible Intl options. Round elapsed magnitudes symmetrically, reject invalid results and replace co-located example tests with executable Node fixtures.

## Impact

Keep the existing exports and native calendar overflow for duration arithmetic. Reject malformed dates that relied on silent normalization. Preserve local interpretation for unzoned timestamps and UTC midnight for date-only strings.

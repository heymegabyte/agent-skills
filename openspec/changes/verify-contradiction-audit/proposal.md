## Why

Removing front matter shifts reported locations. Example code and compatible vendor bans produce misleading findings. Missing rules can pass as an empty audit.

## What Changes

Keep source locations, classify directives once, compare distinct active rules, surface input failures and preserve advisory findings.

## Impact

Only the local contradiction CLI and tests change. Existing JSON consumers retain their fields.

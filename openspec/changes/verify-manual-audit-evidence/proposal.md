## Why

The manual audit accepts a summary without check rows or repository identity. Its two scanner actions have separate outcomes. Manual lint misses long YAML extensions even though local checks include them.

## What Changes

- Require one complete report bound to the dispatched checkout. Reconcile all five named checks and require successful independent scanner steps.
- Check both workflow extensions in manual lint. Exercise the actual report script and reject missing inputs, duplicate rows and mismatched counts.

## Impact

High priority for manual report reliability. Keep dispatch manual, permissions read-only and local verification independent of Actions. Use the existing PyYAML, Bash, jq and Node dependencies.

## Why

The golden scorer compares output to a mock that can itself be inconsistent. A missing model list, wrong customer ID and null pull-request SHA satisfy the original expectations. PostHog fixtures use upstream bodies identical to the required public errors.

## What changes

- Constrain fixture responses to the operation and input. Test plausible but incorrect bodies against the same scorer used in the catalog.
- Check selected object fields recursively, preserving array cardinality and position. Reject unsupported schema rules before evaluation.
- Keep Resend's legacy audience example, exercise its segments replacement, and distinguish public errors from private diagnostics.

## Why

Force pushes, OAuth rotation and outbound emails can bypass review. Two families can reuse a single reference and distinct deletions generate identical receipts.

## What changes

- Use one risk classifier for review and architect selection. Preserve architecture, tenant and migration safeguards.
- Require distinct evidence per assigned reviewer and bind receipts to prompt and scope.
- Verify with synthetic inputs before any provider work. Existing single-reference callers must supply separate references.

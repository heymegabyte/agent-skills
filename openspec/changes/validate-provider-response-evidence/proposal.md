## Why

A synthetic Claude session returned null for an object verdict. Both JSON readers also exposed fixture text when parsing failed. Either outcome undermines independent verification.

## What Changes

- Require unambiguous JSON and keep response bodies out of errors.
- Check structured responses against the submitted schema and enforce the verdict contract for custom launchers.
- Require substantive evidence before starting review.

## Impact

Local subscription inference and delivery review reject invalid responses earlier. No additional credentials, access or external services are required.

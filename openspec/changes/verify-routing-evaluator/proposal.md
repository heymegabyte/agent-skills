# Reject vacuous routing checks

An empty suite, misspelled assertion key or nonexistent forbidden ID can return success during the final validation loop.

- Validate the entire fixture against the local router catalog before dispatch. Share the loader with the authoring audit.
- Preserve the existing case results for valid inputs. Distinguish setup errors from failed expectations.
- Check the offline evaluator with isolated fixtures and the repository cases. No hosted model or live state is required.

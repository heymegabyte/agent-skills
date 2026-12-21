## Decisions

- Reuse the registration archive checks and directory lock. Fetch public release metadata without registration credentials.
- Probe the listener in a scratch extraction so diagnostic files stay out of prepared workers.
- Reject unexpected contents before publishing missing workers. A retry can reuse matching workers after interruption.
- Require registration to independently compare unregistered workers with the current release before changing access.
- Preserve the registered identity checks. Never upgrade or delete an existing worker automatically.

## Operations

- Run `python3 control-plane/prepare-runners.py` on the Linux runner host. This downloads binaries and runs a version probe.
- Check `state/runner-preparation.json` under the AI home. Only the final verified status indicates success.
- On drift, inspect worker ownership and registration before moving any files. A newer upstream release can cause drift.
- The lock coordinates these commands. The host account and GitHub release metadata remain trusted.

## Verification

- Use synthetic archives and mocked GitHub and service calls. No live registration or service activation.

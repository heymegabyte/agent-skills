## Credential handling

The Node process needs the PostHog and Sentry tokens for its own HTTP calls.
[Child processes](https://nodejs.org/api/child_process.html) inherit the parent environment by default.
Copy the environment for each external command and remove both administrative tokens before spawning.
Retain normal Google, broker and Wrangler configuration. Keep the public DSN on stdin for the Worker.

## Verification

Use disposable programs and a local fetch replacement. Record only which names were present.
Exercise both direct analytics settings and one missing setting that requires a broker lookup.
Check that the Worker receives its own credential and the public DSN, and that failed pushes withhold output.
This change covers named process variables. It cannot isolate shared account files or arbitrary user hooks.

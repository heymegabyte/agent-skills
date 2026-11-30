## Why

RTK 1.2.1 proposes a rewrite for `git status --porcelain=v1 -z`. The OpenCode hook also proposes this rewrite after warning that it could not parse the installed OpenCode permissions. The selected OpenCode plugin consumes its JSON stdout independently of that warning. Automatic deployment of this path needs exact-output and authorization controls before the fleet canary.

## What Changes

- Qualify the pinned native interception path in each supported harness and keep one owner for interception per execution path.
- Preserve structured output and the original harness permission decision, including when effective permissions cannot be determined.
- Preserve package-manager resolution, command arguments, working directory, and exit status.
- Gate canary promotion on real harness evidence for eligible commands, raw exceptions, and permission scopes.

## Impact

This is a prerequisite for activating automatic interception. It depends on a verified RTK binary and isolated harness profiles. Provider routes, credentials, scheduling, and configuration ownership remain as recorded in the fleet control plane.

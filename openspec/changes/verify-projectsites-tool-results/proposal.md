## Why

The ProjectSites MCP transport ignores its injected environment and drops the timeout
before reading the body. Launch hides failed workflow reads, secret uploads relay CLI
output, and a binding with the wrong resource can look successful. These are high
priority correctness and confidentiality issues in a shared tool provider.

## What Changes

- Bind requests and child processes to the provided runtime and constrain API destinations.
- Validate bounded responses and preserve partial launch progress without repeating creation.
- Keep secret output private and verify TOML bindings before reporting success.
- Exercise the SDK boundary with offline clients, streams and throwaway executables.

## Impact

Only the ProjectSites MCP package and its tests and documentation are in scope.
A TOML parser is needed to distinguish comments, arrays, and actual binding values.
No production site, Wrangler account or hosted service is used for qualification.

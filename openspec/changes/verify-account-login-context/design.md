## Context

The [Claude CLI reference](https://code.claude.com/docs/en/cli-reference) distinguishes Claude accounts from API and third-party authentication. Clients before 2.1.268 may omit the reported config directory.

## Decisions

- Resolve the subscription launcher beside the canonical script so installed symlinks use the same policy.
- Use the documented default Claude subscription login and JSON status. Require loggedIn and the claude.ai method, checking configDirectory when present.
- Use jq from the Linux bootstrap prerequisites. Reject multiple status objects, invalid JSON and nonzero exits without printing account details.

## Verification

Run the installed command through a temporary symlink with a fake CLI and routing library. Exercise invalid input, stale environment overrides and rejected status. No live credentials or remote probes are required.

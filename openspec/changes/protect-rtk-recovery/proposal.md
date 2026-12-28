# Protect RTK recovery and observation files

## Why

- The Claude hook can append a row past the journal limit. A private file with another hard link can also receive observation or recovery writes.
- Recovery checks the final filename but can follow a substituted store. Concurrent pruning can remove files during retention. A malformed hook event should leave original output intact.

## What Changes

- Bind store operations to a validated directory identity. Check file type, link count, owner and permissions on sensitive files.
- Limit each complete append, prevent concurrent cleanup and reject malformed events and ambiguous output.
- Keep the separately verified macOS native task link exception.

## Impact

- High priority for local command output. Exercise synthetic stores and the installed RTK binary. Leave existing user stores and hook configuration untouched.

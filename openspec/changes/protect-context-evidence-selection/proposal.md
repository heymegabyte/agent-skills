## Why

The recovery and activation commands accept repeated selectors. That can redirect retrieval, deletion or profile changes. OS errors can expose private paths, and Python startup code can add bytes to a checkpoint recovery response.

## What Changes

- Check references before resuming work and isolate the Python recovery subprocess.
- Reject ambiguous selectors before reading or changing private state.
- Check staged plugin ownership and permissions and preserve unrelated profile declarations during activation and rollback.

## Impact

Local evidence retrieval and managed OpenCode configuration tools change. Tests operate on disposable profiles and stores. No installed user profile is activated by this change.

## Why

Eight hardened stdio servers ship comment-only rate limiters. Operators cannot bound bursts across tools in one process, and the Twilio guide describes a different implementation.

## What Changes

- Provide an opt-in rolling minute limit in the stdio generator and all eight hardened packages.
- Report a local tool error and delay before dispatch. Keep list requests available.
- Explain process scope and provider limits in each guide.

## Impact

Existing clients keep unlimited local calls when the setting is absent. No change to upstream permissions, HTTP workers or ordinary stdio packages.

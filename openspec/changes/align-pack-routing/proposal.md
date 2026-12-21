## Why

- The hook scans list lines without checking pack identity or uniqueness. A malformed local declaration can affect selection even though validation rejects it.

## What changes

- Use the existing pack declaration validator in local routing and preserve ordered member IDs. Reject linked pack sources and invalid names before reading content.
- Keep release checks for file coverage and overlap separate from local selection. Missing optional packs remain empty.

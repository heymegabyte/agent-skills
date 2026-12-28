## Why

A repeated ownership claim can request different dependencies or write areas and still report success.
A transfer back to the same instance can also record a handoff that never happened.

## What changes

- Compare explicitly repeated claim terms with the current record under the existing guard.
- Refuse conflicting retries without altering the record. Keep owner-only retries compatible.
- Reject self-transfers and options that would otherwise be ignored by the selected operation.

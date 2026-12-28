# Protect requirement status and project data

An update can close a requirement with no criteria or coverage. Empty links count as proof, simultaneous writers can reuse identifiers and a failed rewrite can truncate the ledger.

- Give all closure paths one rule, with an explicit exception for forced close.
- Reject ambiguous input and malformed stored coverage before reporting success.
- Serialize local writers and replace the file only after a complete write. Preserve JSONL and existing command names.

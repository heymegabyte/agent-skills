# Repo Sync: <YYYY-MM-DD>

---

Record the source checkout, expected target and full source revision. Keep private paths, credentials and raw prompts out of this report.

## What changed globally

- **New artifacts:**
  - `<.agentskills/path/to/new/file>` — <one-line what it does>
  - `<.agentskills/path/to/another/new/file>` — <one-line>

- **Modified artifacts:**
  - `<.agentskills/path/to/changed/file>` — <nature of change: updated/renamed/extended>
  - `<.agentskills/path/to/deleted/file>` — <reason: superseded by X / no longer needed>

- **LEDGER entries added:**
  - `<timestamp>` — `<artifact name>` (trigger: "<trigger phrase>")

- **LEDGER entries superseded:**
  - `<timestamp>` — `<artifact name>` → superseded by `<new artifact>`

## What was updated in the repo

| Repo | Path in repo | Reviewed paths | Observed remote ref |
|---|---|---|---|
| `<owner/repo>` | `<.agentskills/path/mapped-to/repo/path>` | `<file1, file2>` | `<sha>` |
| `<owner/repo>` | `...` | `...` | `...` |

## Verification

Record pending, failed, skipped and verified states separately. Confirm the remote revision with `git ls-remote` and verify the installed copy independently. A local commit alone cannot establish either result.

- [ ] `<verification-step-1>` — e.g. "Claude loads skills from repo without errors"
- [ ] `<verification-step-2>` — e.g. "Trigger phrase fires the new skill in test session"
- [ ] `<verification-step-3>` — e.g. "Superseded entries still resolve from LEDGER"

## Cross-reference

- LEDGER entry: `<timestamp>` for `<artifact name>`
- LEDGER entry: `<timestamp>` for `<artifact name>`
- Supersedes sync: `<prior sync date>` — `<prior sync description>`

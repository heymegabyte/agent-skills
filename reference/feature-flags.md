# Feature flag registry for D1

This example covers the registry table in [the feature flag rule](../rules/feature-flags.md).
Keep overrides and the audit history in their own tables. Check an emergency stop before applying any override.

## Schema

```sql
CREATE TABLE IF NOT EXISTS feature_flags (
  key TEXT PRIMARY KEY NOT NULL CHECK (
    length(key) BETWEEN 1 AND 32 AND key NOT GLOB '*[^a-z0-9_]*'
    AND key NOT GLOB '_*' AND key NOT GLOB '*_' AND key NOT GLOB '*__*'
  ),
  enabled INTEGER NOT NULL DEFAULT 0 CHECK (enabled IN (0, 1)),
  rollout_percent INTEGER NOT NULL DEFAULT 0 CHECK (
    typeof(rollout_percent) = 'integer' AND rollout_percent BETWEEN 0 AND 100
  ),
  stage TEXT NOT NULL DEFAULT 'experimental'
    CHECK (stage IN ('experimental', 'beta', 'stable', 'deprecated', 'killswitch')),
  description TEXT NOT NULL DEFAULT '',
  e2e_tests TEXT NOT NULL DEFAULT '[]' CHECK (
    CASE WHEN json_valid(e2e_tests) THEN json_type(e2e_tests) = 'array' ELSE 0 END
  ),
  smoke_steps TEXT NOT NULL DEFAULT '',
  owner_email TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (stage <> 'experimental' OR (enabled = 0 AND rollout_percent = 0)),
  CHECK (stage <> 'killswitch' OR enabled = 0)
);
```

## Adoption

- A key-only insert reserves a disabled draft. Before release validate the owner, description, test paths, smoke steps and stage policy in the application.
- Set the stage, switch and rollout together. Update `updated_at` on mutation. Record the change and its actor in the audit history.
- A stop can retain the previous percentage for recovery. Never serve a stopped flag, even to pinned users.
- `IF NOT EXISTS` leaves existing tables unchanged. Inspect existing rows and rehearse a separate migration before adopting new constraints.

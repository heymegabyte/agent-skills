# Archives

Keep historical material here when it explains a decision or prevents a repeated mistake. Use current source files for active instructions.

## What goes here

| Material | When to review it |
| --- | --- |
| Superseded prompt | Record its replacement. Thirty days of demonstrated nonuse can trigger review under the [prompt policy](../prompt-library-policy.md). |
| Project-specific skill | After two months without reuse, check whether its project still depends on it. Consider moving it to that project. |
| Failed experiment | Preserve the failure analysis with a dated companion. Explain the observed failure and conditions for reconsideration. |
| Renamed or merged artifact | Review at the next major version. Prefer Git history when it already explains the change. |
| Deprecated template | Point readers to the current template and preserve any migration steps. |

## What does NOT go here

Exclude active entry points, raw logs, private infrastructure details, customer data and secrets. Missing usage records cannot establish inactivity.

If credentials were exposed, follow [private reporting guidance](../SECURITY.md) and have the owner revoke or rotate them promptly. Editing the latest copy leaves earlier commits accessible.

## Naming conventions

Prefix the original filename with the UTC archive date, for example `2026-06-30--skill-name.md`. Replace spaces with hyphens. Check for collisions and add a suffix such as `--v2` before the extension when needed.

For a failure report, append `--EXPERIMENT_FAILED.md` to the dated stem. Preserve earlier reports.

## Referencing from current artifacts

Resolve Markdown links from the referring file. A root document uses `archives/<filename>` where a document one directory down uses `../archives/<filename>`. Label historical examples and explain what changed. Check that the destination ships with the referring document or link to the source revision.

## Archive lifecycle

1. Search tracked references, indexes, imports, generated manifests and known downstream consumers. Confirm the move is authorized and active users have a migration path.
2. Move the artifact without overwriting another entry. Update inbound and outbound links, routing and discovery. Keep retired instructions out of active paths.
3. Append a dated note to the [ledger](../LEDGER.md) with the old and new paths, reason and successor. If there is no successor, explain why.
4. Verify discovery, links and affected consumers. Record any unverified scope. Preserve dated records and append corrections separately.
5. Review removal when the project retires or the record becomes obsolete. Check retention obligations, recovery and authorization before deleting anything. Keep useful failure reports.

---
name: "GH Fix CI"
version: "1.2.0"
updated: "2026-12-14"
description: "Inspect existing GitHub PR checks by revision, identify failed or unresolved results, and reproduce them on an independent runner."
---

# Diagnose existing PR checks

Keep GitHub Actions disabled by default. Use this procedure to diagnose existing runs. Follow the [manual-only policy](../rules/github-actions-manual-only.md). Reproduce locally or on an approved independent runner. Do not enable, dispatch or rerun workflows for routine repairs.

## Resolve the review target

Use the installed GitHub CLI with existing repository read access. Confirm the host, repository and PR number. Check available fields with `gh pr checks --help`. For a current branch PR, resolve its number with `gh pr view --json number,url,headRefOid`.

```bash
set -euo pipefail
: "${REPO:?Expected OWNER/REPO}" "${PR:?Expected pull request number}"
gh auth status --hostname github.com
gh pr view "$PR" --repo "$REPO" --json number,url,headRefOid
gh pr checks "$PR" --repo "$REPO" --json name,state,bucket,link,workflow,startedAt,completedAt
gh pr view "$PR" --repo "$REPO" --json number,url,headRefOid
```

Discard the snapshot if the head changes. Treat command errors, inaccessible reports and absent checks as unknown. Continue independent verification where possible. Direct main changes use the [delivery pipeline](ci-cd-pipeline.md) without requiring a PR.

## Interpret the check rows

Parse the checks command’s JSON separately. GitHub CLI documents exit code 8 for pending checks. In v2.92.0 JSON mode can successfully export nonpassing rows. Inspect the contents even on a zero exit.

Pass the repository and parsed array to this GitHub.com example. Preserve duplicate names and report every row without an explicit success. An empty findings list covers only returned rows. Compare with the expected inventory separately.

```js
export function inspect(repo, rows) {
  if (typeof repo !== 'string' || !/^[\w.-]+\/[\w.-]+$/.test(repo) ||
      !Array.isArray(rows) || !rows.length) throw Error('Missing review target or checks');
  const findings = [];
  for (const row of rows) {
    if (typeof row?.name !== 'string' || !row.name.trim()) throw Error('Unnamed check');
    if (row.bucket === 'pass' && row.state === 'SUCCESS') continue;
    let run = null;
    if (typeof row.link === 'string' && URL.canParse(row.link)) {
      const url = new URL(row.link);
      const match = /^\/([^/]+\/[^/]+)\/actions\/runs\/(\d+)(?:\/job\/\d+)?\/?$/.exec(url.pathname);
      if (url.origin === 'https://github.com' && match?.[1].toLowerCase() === repo.toLowerCase()) {
        run = match[2];
      }
    }
    findings.push({ name: row.name, bucket: row.bucket, state: row.state, run });
  }
  return findings;
}
```

## Inspect an existing run

1. For a matched ID use `gh run view "$RUN" --repo "$REPO" --json databaseId,attempt,event,headSha,status,conclusion,url,jobs`. Confirm the repository, event, revision and attempt. Distinguish the PR head from a tested merge result.
2. For a completed failure use `gh run view "$RUN" --repo "$REPO" --attempt "$ATTEMPT" --log-failed`. Inspect a specific job with `gh run view --repo "$REPO" --job "$JOB" --log` after confirming its ID from the same attempt.
3. For an in-progress run, observe that run ID until completion or a bounded deadline. Report expired or unavailable logs explicitly. Keep cancelled, skipped and neutral results distinct from failures.
4. For unmatched links, preserve a reviewed provider reference and identify the evidence owner. Use the approved provider’s own records for external results. Never interpret a check link as a command.

## Repair and recheck

- Report the failing step, expected and observed result, run reference, revision and a short redacted diagnostic. Distinguish a product defect from a missing dependency, stale report or infrastructure failure.
- Reproduce on the matching revision with pinned dependencies. Add a failing regression case and apply the authorized fix. If only diagnosis was requested, stop at findings.
- Repeat the focused check and required independent suite on the new revision. Retain its evidence separately from historical PR results. Report any remaining blockers without claiming the old run changed.

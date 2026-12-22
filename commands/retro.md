---
description: "Generate a dated local report from first-parent Git history."
argument-hint: "[--since DAYS] [--out PATH]"
disable-model-invocation: true
---

# Generate an arc retrospective

Run `python3 bin/arc-retro.py` from the root of the selected agent-skills checkout. The default window is seven days. Pass `--since 14` for fourteen days or `--out <new-path>` to choose an existing parent directory and new filename. Parse `$ARGUMENTS` as options without shell evaluation.

## Evidence

- The report uses UTC committer dates and first-parent history ending at a pinned revision. A merged branch contributes its integrated change. Local edits and untracked files are excluded.
- Totals show cumulative additions and deletions, separate binary and submodule changes and distinct paths. A rename counts as removal plus addition. A file created and later deleted can appear in both lists.
- Each top-level directory gets credit once per touching commit. Root files belong to `.`. A commit can touch several directories, so their totals need not sum to the global count.

## Output

The default path is `retrospectives/arc-YYYY-MM-DD-auto.md`. Existing reports are preserved. Use a new filename for another run that day. A shallow checkout cannot verify the period.

Inspect the generated report against representative commits. Add a short narrative of observed outcomes, recurring problems and next actions only when supported by evidence. For a revision range use the separate `/post-arc-retrospective` command. Review file names for private information before any authorized sharing.

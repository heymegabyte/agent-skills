# Background Agent Output Contract

Use this contract for background tasks that require a durable Markdown handoff. The orchestrator supplies the assignment, permitted output location and recipient.

## Output directory

- For Claude Code plugin runs, use the [plugin data directory](https://code.claude.com/docs/en/plugins-reference) when available. Other clients need an explicit approved location.
- Use `$CLAUDE_PLUGIN_DATA/agent-output/<agent-name>-<utc>-<run-id>.md`. If the root is unavailable, report that limitation and return the summary through the task channel.
- Use a lowercase slug and a unique run ID containing only ASCII letters, digits and hyphens. Format UTC as `20260628T143022Z` for filenames.
- Restrict access to the intended reader. Reject links escaping the approved directory and create reports without overwriting earlier runs.
- Close the completed file before announcing its path. If a write fails, identify the missing artifact and preserve any valid earlier report.

## Output format

Copy the headings below. Replace placeholders, remove unused optional sections and choose one status.

```markdown
# <agent-name> — <UTC timestamp>

## Task

Describe the requested outcome and scope in one line.

## Summary

Summarize what changed, the strongest evidence and any limitations.

## Results

- Record the check, expected behavior, observed result and relevant revision or environment.
- Distinguish executed checks from skipped or unavailable checks.

## Artifacts

- List each verified artifact path or approved URL and its purpose. Write “None” if no artifacts were created.

## Recommendations

List optional follow-up actions and any dependencies.

## Status

PASS | FAIL | PARTIAL
```

- Use `PASS` when the requested outcome and required checks are verified. Use `FAIL` for a confirmed unmet requirement and `PARTIAL` for incomplete evidence.
- Omit credentials, private prompts, identifying data and raw provider errors. Summarize sensitive findings without reproducing them.

## SessionStart and acknowledgement

- The [registered hook](../hooks/hooks.json) runs [the ownership reminder](../hooks/openspec-ownership-session-start.sh). It does not scan reports or maintain read stamps.
- Send the completed path and status through the originating task channel. The recipient opens the file on demand and acknowledges the specific run.
- If a future [SessionStart hook](https://code.claude.com/docs/en/hooks) announces unread reports, expose only validated identifiers. Keep the report body out of automatic context.
- Track acknowledgements by run ID. A listing, notification or modification time alone cannot prove that the recipient reviewed a report.

## Cleanup

- Keep reports under the approved retention policy. Move durable evidence to an approved archive before removing a plugin or its data.
- The original proposal suggested archiving after 90 days. This contract schedules no automatic deletion or archival.

## Example output file

This illustrative report covers a partial verification. The measurements and paths are synthetic.

```markdown
# deploy-verifier — 2026-06-28T14:30:22Z

## Task

Verify the deployed example.com homepage at six viewport widths and check field performance.

## Summary

The homepage loaded at all six widths. Field performance data was unavailable.

## Results

- The homepage returned HTTP 200 at 375, 390, 768, 1024, 1280 and 1920 CSS pixels.
- Automated accessibility checks reported zero violations in the tested states. Manual testing remains outstanding.
- The test run did not establish field Interaction to Next Paint.

## Artifacts

- `e2e/screenshots/deploy-verifier/2026-06-28/` contains screenshots at the six tested widths.

## Status

PARTIAL
```

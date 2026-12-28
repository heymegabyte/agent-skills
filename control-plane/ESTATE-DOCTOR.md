# Estate doctor

The estate doctor is read-only and emits one digest-addressed JSON report. It
composes Paperclip API/version/accounting/budget, OpenClaw config, secret
presence, runner, backup, sync drift, event dispatch, recovery, provenance, and
existing focused skill/plugin doctor probes. Probe output is sanitized before
composition; the focused doctors retain their own behavior and evidence refs.

Statuses are distinct: `PASS`, `FAIL`, `SKIP`, `BLOCKED`, and `UNVERIFIED`.
Stale PASS evidence becomes UNVERIFIED. Findings deduplicate by stable finding
key. Corrective Paperclip work is emitted as a plan only; this command never
creates issues or changes schedules.

Safe scheduler template (not installed by this repository):

```cron
17 */6 * * * cd /path/to/agent-skills && node --test tests/control-plane-doctor.test.ts >> /var/log/control-plane-doctor.log 2>&1
```

Operators must replace the path and choose an approved receipt destination
before installing a schedule. Fixture execution performs no network mutation.

# Make the telemetry file fixture independent of process defaults

The catalog test for refusing an overly readable fallback file failed with a private umask. Seven of eight delivery cases passed under 077 and all eight passed under 022 on the same revision. Codex owns this test-only repair. Preserve the production client and operator settings.

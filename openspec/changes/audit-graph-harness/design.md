## Lifecycle

Combine caller and host cancellation with a [bounded timer](https://nodejs.org/api/timers.html) before admission. Recheck time and host activity when crossing asynchronous boundaries. Use the earlier of admission expiry and attempt deadline for the worker.

## Results

Before [attempt completion](https://docs.openclaw.ai/plugins/sdk-agent-harness/attempt-runtime), reject malformed successes or cancelled work so the terminal writer records an indeterminate result. Preserve numeric nonzero worker exits. Return safe diagnostics for launcher failures without including private details.

The launcher must honor the cancellation signal. Cleanup can take time after a deadline. Do not abandon a running launcher or delete an endpoint under active work.

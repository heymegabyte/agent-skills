# Connect the hydration CLI to the shared research broker

The hydration CLI can accept research receipts in its library interface, but the
command-line path cannot acquire evidence from the qualified theme.tools broker.
Expose an explicit operator-configured research request and run it only when
the hydration policy calls for research. Keep the request separate from the
user's prompt and validate the authority tuple before invoking the broker.
Feed current primary-source receipts back through normal hydration validation.
Keep default and no-research invocations offline. Verify both cases and reject
invalid operator configuration without starting the broker.

## Why

The authenticated OMEN scheduler canary verified strict OpenCode with graph access, Context Mode and RTK. Scheduled jobs still need a durable gateway endpoint and a reversible host rollout.

## What Changes

- Stage a revision-pinned OpenClaw and fleet bundle on OMEN with a dedicated loopback-only graph gateway and LiteLLM relay.
- Load the scoped LiteLLM credential through the existing broker into the gateway's private runtime directory.
- Confirm authenticated health, run a disposable scheduled check and exercise service rollback without altering existing services.

## Impact

High priority for the OpenCode dispatcher. This depends on the published worker, relay and scheduler bindings. Existing repository schedules and other worker profiles retain their own rollout status.

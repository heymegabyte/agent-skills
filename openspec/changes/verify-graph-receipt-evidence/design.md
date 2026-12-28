## Identity

The producer in `control-plane/openclaw-fleet/cli.ts` combines `Date.now()` with an integer discriminator from zero through 999999. The discriminator distinguishes attempts within a millisecond. It does not measure elapsed time.

## Validation

Validate the decimal spelling before padding the suffix for the existing output format. Reject aliases even when their trace identifiers differ. Direct projection rejects a malformed run and discovery skips that entire run. Keep legitimate distinct attempts in the same millisecond.

## Verification

Use only local disposable host records and the in-memory cloud payload builder. Compare admission and terminal identity, command counters and emitted fields. No remote delivery is required.

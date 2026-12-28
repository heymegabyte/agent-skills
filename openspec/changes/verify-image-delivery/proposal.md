# Make image delivery recipes reproducible

## Why

The existing recipes overwrite some inputs, discard alpha and advertise nonexistent widths. They also dispatch during presigning and assume a native Sharp runtime on Workers.

## What Changes

- Separate the encoder from the queue and adopt confirmed, versioned deliveries.
- Keep output paths distinct and use measured dimensions for every responsive descriptor.
- Align budget checks and rendered evidence with the media release rules.

## Impact

Two guides and a local Node test change. The examples require consumer tooling only. No production queue, deployment or billable transformation runs.

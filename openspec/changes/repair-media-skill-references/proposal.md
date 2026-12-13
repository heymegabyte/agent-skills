## Why

The five media entry points ship without upstream references and scripts. Missing files block setup and translation verification for standalone clients. Two scoring helpers no longer exist upstream.

## What Changes

- Pin external reading to the HyperFrames 0.10.40 source revision and explain local checkout and native plugin behavior.
- Correct the migration, provider and command guidance that depends on those files. Require authorization for external feedback.
- Verify paths against Git objects and catch obsolete script calls without installing plugins.

## Impact

Limited to hyperframes, hyperframes-cli, hyperframes-registry, remotion-to-hyperframes and media-use. No third-party code is bundled. Local execution depends on a trusted upstream checkout or installation.

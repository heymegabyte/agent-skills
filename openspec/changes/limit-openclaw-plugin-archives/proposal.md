## Why

An offline fleet package dry run included two Python bytecode caches. Both OpenClaw packages rely on default npm file selection, which also admits unrelated local files.

## What Changes

- Declare the runtime files for the fleet and VoiceKit packages.
- Align manifest versions with each package and identify the graph harness as conditional.
- Pack both plugins offline and load their extracted entry points in isolated tests.

## Impact

The package boundary changes only for the two OpenClaw extensions. Repository scheduling tools, development sources and fleet deployment scripts remain available in the checkout.

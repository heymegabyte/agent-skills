## Why

All eight generated clients fail TypeScript parsing. Raw OpenAPI names, unresolved references and missing path arguments make the checked-in examples unusable. Repairing the generator and snapshots together prevents repeat failures.

## What Changes

Allocate TypeScript symbols consistently, resolve local component references and parameter overrides, preserve wire paths and migrate all eight local snapshot pairs. Verify strict compilation and mocked runtime requests without contacting APIs. Prioritize local generation and existing users, with no new runtime dependencies.

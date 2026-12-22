## Decisions

Use explicit filenames instead of directory globs. Keep the fleet CLI, graph registration modules and provider relay. The scheduler and graph dispatch commands require repository modules outside the plugin and remain checkout tools.

Telemetry still uses the managed runtime root or the journal copied by fleet sync into a legacy capture. Packaging does not grant a standalone installation access to host telemetry, credentials or providers.

## Verification

Build real archives in temporary package directories with synthetic local state. Check exact archive membership and extracted files, import through the declared extension and compare discovery with registration. Do not start a gateway or invoke providers.

## Why

The compiler discards invalid version fields, accepts pending IDs and permits verified execution after a newer failed live observation. Distinct objects can reuse an ID and requirements can lack a task.

## What Changes

- Check the original input, reserve the selected MCP namespace and bind each requirement to work.
- Validate explicit uncertainties and use the latest live observation, including tied timestamps.
- Preserve a validated snapshot and exercise the documented command with invalid inputs.

## Impact

The version 1 inventory and offline fixtures become stricter. Existing catalogs with ambiguous IDs or missing task coverage must resolve them before validation. This change makes no live calls.

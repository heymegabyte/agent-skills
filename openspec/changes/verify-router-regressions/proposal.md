# Isolate and run the router regressions

The Python suite inherits ambient router settings. Telemetry can reach the caller's path and the vector exclusion check lacks a positive ranking control. The catalog gate does not run this suite.

## Scope

- Exercise the staged Python suite through the catalog's Node test runner, including an extracted package under a disposable home.
- Pin router time, restore environment and module settings, and require embedding mocks and telemetry checks to demonstrate the expected path.
- Keep production routing logic and the separate prompt acceptance suite unchanged.

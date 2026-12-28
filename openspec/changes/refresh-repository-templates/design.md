## Decisions

Keep the Worker example small enough for local verification. Separate optional services from the minimum runnable route. Retain the existing report headings and ledger keys used by operators. Treat local lint policy as a project choice and distinguish settings applied by hooks from standalone tools.

## Verification

Extract the Worker into a temporary directory and verify health, method and missing-route behavior. Parse metadata and the ledger. Check staged message conventions, lint configuration and installation behavior without changing a consumer.

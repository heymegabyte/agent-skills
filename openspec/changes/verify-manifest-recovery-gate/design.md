## Scope

The website manifest is a recovery index for rules and skills outside the routing budget. A matching string cannot demonstrate that a reader can recover a missing file.

## Decisions

- Load the adjacent pack contract once and require membership of the manifest itself. Reject empty, duplicate and malformed inventories.
- Apply the shared wiki dialect to the manifest body. Preserve the catalog's convention of a single inline code span around a complete wiki link.
- Verify each rule, numbered skill and universal build submodule at the expected path. Reject directories or links substituted for regular local documents.

## Verification

Run the CLI in disposable catalogs with visible, hidden and unresolved links. Check exit status and diagnostics for invalid inputs and verify the published manifest separately.

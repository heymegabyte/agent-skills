## Decisions

Reject repeated selectors even when the values match. Preserve literal byte filtering, the existing expiry diagnostic and usage versus operational exit codes. Print static errors instead of exception text.

Checkpoint evidence keys identify a single digest and completeness assertion. Reject duplicate keys and malformed RTK references before dispatch. Launch the recovery subprocess in isolated mode with only the trusted sibling module path restored.

Validate the profile and plugin separately. Only activate an owner-controlled staged file through owner-controlled directories. Require an exact match before deleting a declaration. Permit rollback after a staged plugin is removed when the same checked-out adapter still identifies the declaration.

## Limitations

These tools assume a stable, owner-controlled filesystem during the operation. A changed adapter or a different canonical plugin path can change the expected declaration. A mismatching declaration is preserved.

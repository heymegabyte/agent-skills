## Why

A repository-wide run can report green for a different push. A pending run can also return success after the wait expires.

## What changes

Scope the latest run to local HEAD, follow its ID, bound waiting and report missing or invalid evidence explicitly. Keep the optional CLI skip and single-run scope.

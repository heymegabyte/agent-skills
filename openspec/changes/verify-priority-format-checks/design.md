## Context

Routing uses a leading YAML mapping, optional priorities and canonical aliases for portable installations. Priority labels have fallback mappings in the router but are prohibited in checked-in catalogs.

## Decisions

- Reuse discovery and parsing in the shared audit adapter. Validate the Python type before JSON conversion to keep integral floats and booleans distinct from integers.
- Accept any positive integer, including archive tiers. Ignore optional omissions and unrelated nested examples.
- Fail closed for malformed frontmatter. Preserve machine-readable findings on standard output and send scan errors to standard error.
- Add a root override for isolated tests. Load router code only from the installed checker location.

## Verification

Check both report and CI modes in temporary catalogs. Exercise all consumers of the shared audit helper and check the actual repository.

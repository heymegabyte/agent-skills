## Why

The frontend pack has two numbered skills and twelve rules. Quality found both skills, the budget report found none and DOT exported 255 members. Unfiltered budgets omitted four named extensions. These errors make the reports unsuitable for release review.

## What Changes

- Share the repository metadata parsers, exact pack membership and marker handling across the three reports.
- **BREAKING** Emit undirected DOT for co-membership and reject invalid filters.
- Distinguish missing budgets from measured usage and remove unsupported cycle claims.

## Capabilities

### New Capabilities

- `unify-skill-health-reports` keeps skill selection and pack reports consistent.

## Impact

The checkout commands use Node 24 and the existing Python and PyYAML metadata readers. Consumers of directed DOT must accept undirected edges.

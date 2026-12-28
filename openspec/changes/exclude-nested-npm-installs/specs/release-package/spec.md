## Purpose

Keep npm package contents independent of local fixture installations.

## ADDED Requirements

### Requirement: Exclude nested dependency installations

The npm package SHALL retain fixture sources and omit installed node_modules trees within them.

#### Scenario: Package after a consumer installation

- **WHEN** npm packs a checkout containing a fixture with installed dependencies
- **THEN** every regular archive member and its bytes match a clean checkout at that revision

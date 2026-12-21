## Purpose

Keep RTK installation and inspection tied to the same verified release contents while protecting existing activations.

## ADDED Requirements

### Requirement: Preserve release identity

The installer and doctor SHALL consume the same bounded, verified payload and leave unrelated files intact.

#### Scenario: A cache entry changes after verification

- **WHEN** the verified archive path is replaced
- **THEN** use the original verified bytes or fail without running the replacement

#### Scenario: Ambiguous archive

- **WHEN** multiple entries name the executable or its size exceeds local limits
- **THEN** reject before the version probe

#### Scenario: Stage only

- **WHEN** the active path indirectly reaches a different binary at the selected destination
- **THEN** leave that binary and the activation link unchanged

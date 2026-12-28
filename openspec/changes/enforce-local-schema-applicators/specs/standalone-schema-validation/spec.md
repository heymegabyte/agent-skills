## Purpose

Validate the constraints used by prompt hydration, research and operational evaluation artifacts in standalone consumers.

## ADDED Requirements

### Requirement: Honor schema combinations

The validator SHALL check exclusive and inclusive choices and negation without leaking failed branch diagnostics into a successful evaluation.

#### Scenario: Invalid prompt evidence

- **WHEN** a required readiness domain is marked not applicable
- **THEN** the conditional negation rejects the domain

#### Scenario: Ambiguous choice

- **WHEN** two alternatives match an exclusive choice
- **THEN** the validator reports a failed exclusive choice

### Requirement: Apply structural and scalar constraints

The validator SHALL enforce tuple positions, matching property patterns, text length and numeric bounds.

#### Scenario: Closed tuple

- **WHEN** an array declares prefix items and disallows remaining items
- **THEN** matching prefix entries pass and extra entries fail

#### Scenario: Research identifier

- **WHEN** an identifier exceeds the length allowed by the evidence schema
- **THEN** validation reports a length error

### Requirement: Resolve embedded resources safely

The validator SHALL resolve pointers and anchors within the supplied document, reject unresolved references and propagate only successful branch annotations.

#### Scenario: Recursive child

- **WHEN** a child references the root schema
- **THEN** validation follows the child and rejects a cycle that revisits the same schema and instance location

#### Scenario: Dynamic override

- **WHEN** a dynamic reference targets a dynamic anchor with an outer override
- **THEN** the outermost active matching dynamic anchor takes precedence

#### Scenario: Unsuccessful alternative

- **WHEN** a failed alternative is the only branch evaluating an extra property
- **THEN** a prohibition on unevaluated properties rejects that property

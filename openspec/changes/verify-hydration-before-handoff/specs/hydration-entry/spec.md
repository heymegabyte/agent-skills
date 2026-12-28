## Purpose

Require evidence tied to the original request before launching a host and enforce consistent maintenance limits across entry points.

## ADDED Requirements

### Requirement: Require evidence before handoff

The explicit wrapper SHALL reject a malformed or unrelated response before reporting
hydration or starting the trusted host. Child errors SHALL omit input fragments.

#### Scenario: Unresolved support

- **WHEN** a row references evidence absent from the response
- **THEN** the wrapper emits no receipt and never launches the host

### Requirement: Keep maintenance admission consistent

The native hook and explicit wrapper SHALL reject malformed maintenance metadata.

#### Scenario: Conflicting depths

- **WHEN** the two depth fields disagree
- **THEN** both entry points reject the request before hydration

### Requirement: Keep catalog evidence independent

Hydration SHALL cover accounts for catalog contributions and preserve independent
copies of each capability's supporting references.

#### Scenario: Plural contribution terms

- **WHEN** a catalog calls for submissions or moderators
- **THEN** account requirements appear and editing one requirement leaves the others unchanged

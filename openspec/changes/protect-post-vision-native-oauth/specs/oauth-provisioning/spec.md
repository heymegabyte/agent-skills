## Purpose

Verify OAuth sign-in against the selected provider while keeping sensitive redirect parameters private and reporting incomplete provisioning.

## ADDED Requirements

### Requirement: Preserve the Post Vision native credential boundary

The legacy provisioning helper SHALL recognize Post Vision before credential input and direct the operator to the approved property-specific native sync. It SHALL leave unrelated legacy providers unchanged.

#### Scenario: Canonical registration
- **WHEN** the operator requests a checklist for Post Vision or its www alias
- **THEN** only the canonical Better Auth Google and GitHub callback URLs appear with the approved Production destination and held-login instructions

#### Scenario: Legacy command against a protected Worker
- **WHEN** a wire, set or verify command selects Post Vision by host or local Worker evidence
- **THEN** the helper exits unsuccessfully before reading a secret or dispatching a provider command, even with a different explicit host

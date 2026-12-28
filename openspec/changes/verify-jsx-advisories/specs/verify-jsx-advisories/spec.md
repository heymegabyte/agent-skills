## Purpose

Flag JSX keys generated during rendering and prompt a visual check for plain inline styles without misclassifying attributed tags or text examples.

## ADDED Requirements

### Requirement: JSX advisories

The checks SHALL report direct random React keys and attribute-free inline style expressions while preserving existing warning identifiers.

#### Scenario: Generated key

- **WHEN** a key directly calls Math.random or crypto.randomUUID
- **THEN** the check reports the key and leaves stored identifiers and unrelated properties alone

#### Scenario: Style expression

- **WHEN** an attribute-free style element wraps a JSX expression
- **THEN** the check recommends verifying the result without asserting a runtime failure

#### Scenario: Exclusions

- **WHEN** a style has attributes or exists only inside a source string
- **THEN** the style advisory emits no finding

## Purpose

Locate conflicting directives in active Markdown with reproducible line references and disclose when the corpus could not be checked.

## ADDED Requirements

### Requirement: Conditional review evidence

The audit SHALL display a leading conditional from the same physical line when a later matched clause omits it. The additional display text SHALL leave candidate selection unchanged.

#### Scenario: A self-review cannot establish independent review

- **WHEN** a rule starting with a self-review condition is matched on a later claim prohibition
- **THEN** both human and JSON reports show the earlier condition separately from the matched action

#### Scenario: Unrelated topics stay separate

- **WHEN** only a leading condition mentions another topic
- **THEN** the later directive gains no subject tokens from that condition

#### Scenario: Excerpts end beside a supplementary character

- **WHEN** the excerpt limit falls between UTF-16 surrogates
- **THEN** the excerpt remains well-formed and shows the matched directive

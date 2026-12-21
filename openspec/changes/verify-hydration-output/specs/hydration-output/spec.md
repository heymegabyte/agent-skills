## Purpose

Make research decisions visible in both reports, isolate request Markdown and prevent premature OpenSpec exports.

## ADDED Requirements

### Requirement: Consistent hydration output

The hydrator SHALL expose explicit web research decisions in both human reports and keep request Markdown separate from the generated gate.

#### Scenario: Local fix with explicit web research

- **WHEN** the user asks to search the web before a local correction
- **THEN** required research and the number of accepted receipts appear in both reports

#### Scenario: Unclosed Markdown fence

- **WHEN** a request contains an unmatched code fence
- **THEN** the gate remains a separate heading and JSON preserves the original request

### Requirement: Explicit export results

An explicit OpenSpec export SHALL fail when a cascade cannot be produced.

#### Scenario: Blocked export

- **WHEN** the output path is given without a cascade or without readiness
- **THEN** exit status is nonzero with a diagnostic and no generated files

#### Scenario: Optional preview

- **WHEN** a hook requests a cascade without an output directory and readiness remains pending
- **THEN** the CLI returns the ordinary hydration report

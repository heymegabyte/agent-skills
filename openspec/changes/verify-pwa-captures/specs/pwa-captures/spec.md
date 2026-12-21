## Purpose

Capture installation previews of the intended page at narrow and wide widths, rejecting redirects to unrelated content.

## ADDED Requirements

### Requirement: Capture real installation previews

The preview workflow SHALL produce three verified screenshots across narrow and wide layouts and require the expected document.

#### Scenario: Unrelated route

- **WHEN** a redirected page responds with HTTP 200
- **THEN** capture stops

## Purpose

Prevent text that resembles metadata from satisfying public route checks or granting an offline exception.

## ADDED Requirements

### Requirement: Static metadata respects text boundaries

The offline scanner SHALL end head collection on visible body text and SHALL ignore apparent tags in noframes and plaintext content.

#### Scenario: Text before a fallback directive

- **WHEN** visible text precedes the robots tag in the root fallback
- **THEN** the document remains subject to public checks

#### Scenario: An example includes a script

- **WHEN** structured data occurs only as text inside noframes or after a plaintext start tag
- **THEN** it does not count as a JSON-LD block

#### Scenario: Ordinary document prefix

- **WHEN** the document starts with a byte order mark, HTML doctype, comment and whitespace
- **THEN** the scanner still recognizes the following head metadata

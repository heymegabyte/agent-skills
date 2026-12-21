## Purpose

Bind the current policy to the selected Git snapshot and preserve files on rejected installs.

## ADDED Requirements

### Requirement: Bind the current policy to the selected Git snapshot and preserve files on rejected installs.

The implementation SHALL bind the current policy to the selected Git snapshot and preserve files on rejected installs.

#### Scenario: the selected canonical file differs from its committed contents

- **WHEN** the selected canonical file differs from its committed contents
- **THEN** reject the projection before writing any destination.

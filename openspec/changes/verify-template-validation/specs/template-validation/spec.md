## Purpose

Check TypeScript utilities for documented exports and real test calls by inspecting syntax without executing the source.

## ADDED Requirements

### Requirement: Verify utility evidence

The source validator SHALL inspect TypeScript syntax without executing scanned files, recognize direct Node test calls and require documented exports.

#### Scenario: A source utility has standalone coverage

- **WHEN** an explicit Node test callback calls a directly imported utility
- **THEN** the utility satisfies the test-presence check

#### Scenario: A marker exists only in comments

- **WHEN** a utility contains a test marker in a comment and lacks an eligible test
- **THEN** the checker reports missing test coverage

#### Scenario: A directory is empty

- **WHEN** there are no eligible source utilities
- **THEN** CI validation exits unsuccessfully

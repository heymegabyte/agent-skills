## Purpose

Keep local workspace and artifact names private when workflow commands cannot resolve their inputs.

## ADDED Requirements

### Requirement: Controlled workflow input failures

The workflow tools SHALL report input errors without echoing private arguments, local exception details or tracebacks.

#### Scenario: Missing or looping path

- **WHEN** a supplied workspace or file cannot be resolved
- **THEN** reject the request before launching work and identify the affected input category

#### Scenario: Repeated file option

- **WHEN** an invocation supplies multiple file selectors
- **THEN** reject the ambiguous selection without creating a fallback journal

#### Scenario: Literal command options

- **WHEN** an approved command uses its own workspace option
- **THEN** pass the command arguments through unchanged

#### Scenario: Negative daemon status

- **WHEN** the daemon reports that it is not running
- **THEN** do not dispatch the Ruflo pre-task hook

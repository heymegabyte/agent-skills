## Purpose

Keep final validation finite and make the reported result match the scope of available evidence.

## ADDED Requirements

### Requirement: Bounded execution

The runner SHALL enforce one valid deadline across revision lookup and all checks, terminate its active check on interruption and skip subsequent checks after failure.

#### Scenario: Child ignores termination

- **WHEN** the budget expires during a resistant subprocess
- **THEN** validation fails and stops the owned process group on POSIX

### Requirement: Accurate completion

The runner SHALL require a stable source revision and passing repository findings. Loop instructions SHALL distinguish incomplete stops from verified completion.

#### Scenario: Installed targets absent

- **WHEN** only installed targets lack a supplied root
- **THEN** the report distinguishes passing repository checks from unverified installed targets

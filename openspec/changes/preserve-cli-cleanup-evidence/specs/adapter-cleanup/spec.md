## Purpose

Retain usable private diagnostics when a CLI process group exits during cleanup.

## ADDED Requirements

### Requirement: Verify cleanup once per launch

The adapter SHALL avoid duplicate termination after a cleanup failure and report unconfirmed cleanup as failure.

#### Scenario: A group disappears during teardown

- **WHEN** the leader has exited and a denied cleanup signal is followed by confirmed group disappearance
- **THEN** preserve the original timeout outcome without launching a fallback

#### Scenario: Permission remains denied

- **WHEN** a group is still present or permission remains denied after bounded probes
- **THEN** retain a failure trace and withhold successful output

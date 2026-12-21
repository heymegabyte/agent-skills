## Purpose

Check the web manifest against its actual images and the served release so stale or inconsistent installation metadata is caught.

## ADDED Requirements

### Requirement: Verify the release manifest

The manifest example SHALL pass the static PWA checker with matching assets and reject a stale or incorrectly served release.

#### Scenario: Inconsistent screenshot

- **WHEN** the declared dimensions differ from the supplied PNG
- **THEN** the static fixture fails the screenshot check

#### Scenario: Stale identity

- **WHEN** an older manifest returns successfully at the intended URL
- **THEN** the readback check rejects the mismatched contents

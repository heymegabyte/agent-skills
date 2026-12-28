## ADDED Requirements

### Requirement: Local private SDK release

The release process SHALL support qualified Nexus publication from an authorized local host using exact archived bytes and a pinned local qualification receipt.

#### Scenario: Hosted Actions is unavailable

- **WHEN** an authorized host qualifies the exact release source and verifies the local bundle
- **THEN** it can rehearse and publish using the existing Nexus release implementation and verify the same bytes through authenticated read-back

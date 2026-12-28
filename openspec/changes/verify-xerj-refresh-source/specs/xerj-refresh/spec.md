## Purpose

Bind document refreshes to the selected workspace and a complete generation.

## ADDED Requirements

### Requirement: Publish original committed documents only

The refresher SHALL read original committed blobs from the chosen workspace even when launched by a hook.

#### Scenario: A different Git directory or replacement object is configured

- **WHEN** the caller requests a committed guide
- **THEN** only the selected workspace's original content enters the batch

### Requirement: Preserve the last usable receipt

The publisher SHALL verify the response and the reader's size bound before replacing the current receipt.

#### Scenario: The visible count hides incomplete results

- **WHEN** the count matches but the server reports a failure or early termination
- **THEN** the refresh fails and leaves the prior receipt intact

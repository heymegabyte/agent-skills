# Local Stop review

## Purpose

Give Claude users a bounded, private review of recently changed code without delaying the next prompt or treating a scanner finding as verified learning.

## ADDED Requirements

### Requirement: Bound and isolate the local advisory

The opt-in Stop worker SHALL use trusted local Semgrep rules and private temporary copies of eligible TypeScript, TSX, shell and package manifest inputs. It SHALL consider staged blobs, working edits, untracked files outside Git ignores and current files touched by up to ten recent first-parent commits within ten minutes. It SHALL cap selection at 32 files, 256 KiB per file and an 18-second command budget.

#### Scenario: Staged and working versions differ

- **WHEN** the staged TSX blob contains an unstable React key and the working copy has corrected it
- **THEN** the scan checks both versions and the staged finding remains visible
- **AND** a filename containing shell syntax is handled as data

#### Scenario: A link points outside the checkout

- **WHEN** an eligible untracked file and an external symlink are discovered
- **THEN** the worker scans the regular file and marks the receipt partial without following the link

### Requirement: Keep findings local and advisory

The worker SHALL avoid concurrent scans per checkout, reuse matching successful results and keep private receipts free of source, file names and transcripts. It SHALL leave policy updates to separate evidence review.

#### Scenario: A scan cannot complete

- **WHEN** the scanner executable is unavailable or the command times out
- **THEN** the worker records unavailable or timeout with partial coverage and leaves the prompt unblocked

#### Scenario: An unchanged request repeats

- **WHEN** a completed finding receipt has the same fingerprint, revision and coverage as the next request
- **THEN** the worker reuses the receipt without invoking Semgrep again or persisting a lesson

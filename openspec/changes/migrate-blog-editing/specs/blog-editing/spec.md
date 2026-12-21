## Purpose

Apply reviewed blog edits as one complete update while protecting quotations, unrelated posts and concurrent author changes.

## ADDED Requirements

### Requirement: Subscription blog editing

Both commands SHALL use typed subscription responses and publish a complete validated selection or leave the previous corpus intact.

#### Scenario: Partial results

- **WHEN** an input, review or publication fails before replacement
- **THEN** exit unsuccessfully without replacing the post file or removing images

#### Scenario: Import then enhance

- **WHEN** a valid feed is imported and one post is enhanced
- **THEN** its metadata and quotations survive and other posts remain unchanged

#### Scenario: Concurrent change

- **WHEN** another author saves the corpus before the review completes
- **THEN** refuse to overwrite their change

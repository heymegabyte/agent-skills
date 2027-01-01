# instruction-policy-distribution Specification

## Purpose

Distributes one versioned operating policy through supported instruction and launch surfaces and proves that coordinators and workers actually loaded the same policy.

## Requirements

### Requirement: One canonical compact policy owns shared semantics

The system SHALL maintain one concise canonical policy with a stable identifier, version, and digest while routing detailed procedure to focused skills and references.

#### Scenario: Shared policy changes

- **WHEN** maintainers revise common operating semantics
- **THEN** they edit the canonical policy and regenerate managed consumers rather than manually reconciling copies

### Requirement: Supported instruction surfaces are generated safely

Repository, global, plugin, harness, coordinator, and worker instruction files SHALL receive managed policy blocks without overwriting unrelated user-controlled instructions.

#### Scenario: Publish workflow regenerates instructions

- **WHEN** a release or fleet sync projects the policy
- **THEN** generated outputs retain the canonical block and unrelated instructions byte-for-byte outside managed boundaries

### Requirement: Installation uses an explicit verified source

Fleet synchronization SHALL identify the source checkout and revision explicitly and SHALL fail when an ambiguous or divergent installed symlink would propagate stale policy.

#### Scenario: Installed plugin differs from selected source

- **WHEN** the active plugin resolves to another dirty or divergent checkout
- **THEN** installation stops with source, revision, and drift evidence instead of copying from the ambiguous tree

### Requirement: Runtime loading is proven by receipts

Every supported coordinator and worker path SHALL report the same policy identifier and digest plus **Prompt Hydration** as its first engineering stage through an approved launch or controlled fixture.

#### Scenario: Fresh coordinator launches a worker

- **WHEN** a newly started coordinator delegates a bounded task
- **THEN** both processes return matching policy receipts and the worker demonstrates relevant skill invocation

#### Scenario: Harness exposes no prompt hook

- **WHEN** a supported harness cannot intercept prompt submission
- **THEN** its approved wrapper or explicit entry command performs hydration and emits an honest receipt without claiming a native hook

### Requirement: Drift and destructive generation fail CI

CI and the bounded final loop SHALL detect stale managed blocks, missing installed targets, publish-time policy loss, and coordinator-worker digest mismatches.

#### Scenario: A generated file is edited by hand

- **WHEN** its managed policy block no longer matches the canonical digest
- **THEN** validation fails with the canonical source and regeneration command

### Requirement: Paperclip entrypoints share one project admission procedure

The maintained Paperclip skills SHALL direct operators to check the authorized product and shared repositories before running a prompt. They SHALL distinguish company identity, checkout isolation and computer placement.

#### Scenario: A new eligible project or a resumed task

- **WHEN** an operator prepares an active Git project
- **THEN** the procedure preserves a single primary and distinct approved shared sources, verifies access and revisions, and preserves existing work
- **AND** it withholds dispatch for unverified or conflicting sources and excludes inactive and test projects

#### Scenario: An occasional role is considered for cloud execution

- **WHEN** another project needs an existing agent
- **THEN** the procedure checks company authority, effective concurrency, workspace isolation and the existing lease
- **AND** it limits Daytona placement to qualified, funded and authorized work while preserving local duties

#### Scenario: A client loads the published skills

- **WHEN** the Paperclip entrypoint, operations, coordination or their supported client projections are used
- **THEN** they resolve to one packaged procedure and a consistent theme.tools ownership rule

### Requirement: Site agents choose a verified starter and scope account plans

The website and app skills SHALL share one procedure for trusted starter reuse and offline account planning.

#### Scenario: A fresh sibling is authorized

- **WHEN** an operator has a locally reviewed current-revision bundle, its independently trusted attestation SHA-256 and the referenced qualification receipt
- **THEN** the procedure supplies all three arguments to the shared materializer and verifies the generated project
- **AND** absent a complete set at the outset it prescribes the ordinary source path

#### Scenario: An existing project or a failed check

- **WHEN** the target already contains work or the verification fails
- **THEN** the rule preserves existing work, prohibits an automatic retry on a different path, and retains shared components and compact validated JSON

#### Scenario: A new site receives its first document

- **WHEN** a freshly installed starter includes the composition command and its starter document is still null
- **THEN** an agent may supply a brief and independent route drafts, or a complete downloaded spec alone
- **AND** earlier releases and existing sites retain their supported validator and edit path

#### Scenario: A brief asks for sign-in or connected services

- **WHEN** the operator needs registration requirements
- **THEN** the instructions distinguish Web from site, sign-in from service access, and planning from activation
- **AND** the workflow uses the verified local SDK without triggering an automatic install or exposing private inputs
- **AND** workflow actions and MCP access require their own authorization

#### Scenario: The site authoring skills are installed

- **WHEN** a supported client receives a site or account brief
- **THEN** both the role and reserved website checklist link to the canonical procedure and name the current mapped UI package
- **AND** specific prompts surface the rule within the normal routing budget

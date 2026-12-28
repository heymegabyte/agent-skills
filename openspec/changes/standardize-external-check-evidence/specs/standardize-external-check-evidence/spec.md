## Purpose

Help delivery owners record an external check exactly as performed so reviewers can reconstruct its inputs and interpret its exit status.

## ADDED Requirements

### Requirement: REQ-IMPROV-66FC5CB82D22D20A — External check evidence template

The reusable Markdown template at `control-plane/templates/external-acceptance-evidence.md` SHALL provide five empty, self-describing fields in this order. Frozen command, Observed exit status, Exact check source, Source digest, and Commit-qualified dependency excerpts.

#### Scenario: External check evidence template is observably verified

- **GIVEN** the template is implemented at the sole owned path and accepted host materials supply the frozen Bun invocation, exact check source, pinned dependency excerpts, and digest convention
- **WHEN** the delivery owner runs the frozen host-approved Bun template check as the sole acceptance check
- **THEN** the check result is the acceptance evidence for the template's five labeled fields, and the owner records the actual numeric exit status, including any observed nonzero value
- **AND** The field instructions SHALL call for the frozen host-approved invocation and the exact host-designated check source verbatim in their respective fields, the actual numeric exit status including any observed nonzero value, and the host-approved digest algorithm and value covering the exact check source. Each dependency excerpt SHALL include its full originating commit ID, repository-relative path, and verbatim text. The template SHALL contain no code blocks, executable additions, external links, deployment steps, or extra verification obligations.

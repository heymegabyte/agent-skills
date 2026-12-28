## Purpose

Show operators how to supply coordinator input by file or standard input and explain how the wrapper passes validated JSON.

## ADDED Requirements

### Requirement: Document coordinator input options and the wrapper handoff

`control-plane/RUNTIME.md` SHALL preserve the current file-based command verbatim, place one short runnable example beside it showing the coordinator reading valid pipeline input JSON from standard input with `--input -`, and state in one sentence that the hydration wrapper passes its validated JSON snapshot to the coordinator on stdin.

#### Scenario: Existing file command is preserved

- **WHEN** the host independently compares the edited runbook with the pinned `control-plane/RUNTIME.md`
- **THEN** the existing file-based command matches verbatim

#### Scenario: Direct stdin example is documented

- **WHEN** the host independently reviews the new example against the pinned coordinator source
- **THEN** the runbook shows one short runnable command beside the existing file-based command that feeds valid pipeline input JSON to the same coordinator entrypoint via `--input -` and explains that the coordinator reads it from standard input
- **AND** The added text SHALL use only facts grounded in the repository's CLI and wrapper sources. Derive the entrypoint, arguments, and valid input from the pinned source.

#### Scenario: Wrapper stdin handoff is documented

- **WHEN** the host independently reviews the added sentence against the pinned hydration wrapper source
- **THEN** the sentence states that the wrapper passes its validated JSON snapshot to the coordinator on stdin

The host-approved Bun documentation check is the sole executable acceptance check for this requirement.

## Purpose

Find exact trigger phrases shared across catalog files and distinguish genuine collisions from repeated entries or incomplete scans.

## ADDED Requirements

### Requirement: Exact phrase collision detection

The audit SHALL scan every root-level skill and top-level rule recognized by the shared catalog and count each normalized phrase at most once per file.

#### Scenario: Equivalent YAML forms

- **WHEN** two files share a phrase through different YAML list styles, casing or surrounding whitespace
- **THEN** report the phrase once with sorted paths and HIGH confidence

#### Scenario: Invalid or incomplete catalog

- **WHEN** the scanner finds malformed routing metadata, fails to load the catalog or discovers no files
- **THEN** return status 2 and diagnostics on stderr without a partial report

#### Scenario: CI and advisory output

- **WHEN** a catalog contains exact shared phrases
- **THEN** the default report succeeds and CI returns status 1 after writing the full report

#### Scenario: Single-file repetition

- **WHEN** one file repeats a trigger and no other file declares it
- **THEN** the phrase contributes to the distinct count without creating a collision

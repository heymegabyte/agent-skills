## Purpose

Keep legacy blog images reachable after renames through redirects to identical files in the selected project.

## ADDED Requirements

### Requirement: Preserve legacy blog image URLs

The generator SHALL use the selected project, map missing blog images to byte-identical local files and preserve every live path.

#### Scenario: Verify a real project outcome

- **WHEN** a nested file is renamed before a commit
- **THEN** the generator writes one encoded redirect to the new location and does not delete either file.

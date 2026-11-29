**Architect Role:** assigned

## Context

The intake identifies the prior stdin verification as evidence for three observed parsed-payload paths and a known wrapper source. The supplied packet omits the literal paths, wrapper source path, original document bytes, and approved check command and source. Resolve those details from authorized local code or trusted-host evidence before drafting or signing off.

## Goals / Non-Goals

Keep the change confined to one concise section appended to `control-plane/RUNTIME.md`. Preserve the existing instructions byte for byte. Use only the host-approved Bun documentation check for acceptance. Additional examples, runtime changes, and deployment are outside scope.

## Decisions

Append the section after the original bytes, with any needed Markdown separator added at EOF. Keep all five required terms within a single heading's section. Ground each repository claim in local code and keep the example to the three observed parsed-payload paths and the known wrapper source. Use repository-relative source paths in the prose and attribute commit qualification to the trusted host's supplied evidence, with no revision literals in the new section.

# Verify original release history

## Why

Local Git replacements can change the release draft without changing the candidate ID. Hook variables can select an unrelated repository. Offline consumer checks also differ in whether they freeze the dependency graph.

## What Changes

- Bind the executable history example to original objects in the selected checkout.
- Test the real Git range and distinguish bundle checks from frozen installs.

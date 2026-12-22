# Review destructive Git pushes

## Why

The conference recognizes standalone force flags but misses equivalent refspecs, global Git options and remote branch removals. Local repositories reproduced both history rewinds and branch loss.

## What Changes

- Classify explicit forced updates and remote removals before roster selection.
- Preserve ordinary pushes, bare matching refspecs and unrelated flags in other commands.

## Impact

Protected prompts need scoped authority and independent reviewers. No Git command is run by the classifier.

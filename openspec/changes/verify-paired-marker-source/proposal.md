# Verify the marker comparison against its source

## Why

Counting search rows and checking the first marker leaves later changes undetected. A matching recovery can repeat the same wrong baseline. A foreign session on a progress event or a nested tool exchange can also appear in a passing turn.

## What Changes

- Verify the complete expected search output and source fixture before launching a provider.
- Reject conflicting session metadata and nested tool observations.
- Exercise these cases offline without provider access.

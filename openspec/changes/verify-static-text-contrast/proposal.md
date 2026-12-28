## Why

The static contrast check passed missing evidence, ignored transparency and inferred font sizes from class names. This can pass small light text against white.

## What Changes

Measure explicit declaration pairs, classify unresolved pairs as incomplete and document when rendered checks remain necessary.

# Verify extracted font names

## Why

Substring searches accept unrelated strings and skip logo-only projects.

## What changes

The offline gate SHALL compare complete extracted family names against static declarations and supported stylesheet imports. Add regression fixtures and check the published file set.

## Impact

Site generation consumers can run this check locally before browser review.

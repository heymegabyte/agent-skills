# Verify Browser Run outputs

## Why

A rejected render could be cached as a PNG. Navigation failures could abandon a running browser.

## What changes

Validate response metadata and binary prefixes before publishing. Always release a dedicated browser.

## Impact

Two runnable guide examples and offline checks cover both operations without spending browser minutes.

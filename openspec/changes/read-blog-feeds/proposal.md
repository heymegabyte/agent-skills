## Why

The importer detects Atom but only parses RSS items. Empty or invalid source data can replace posts with an empty array. The existing importer drops explicit query strings and silently invents missing dates.

## What Changes

Read RSS, Atom and Squarespace collections through one adapter. Preserve direct source URLs, bound each read and reject incomplete batches before editing. Support root discovery without treating a feed as proof of complete historical coverage.

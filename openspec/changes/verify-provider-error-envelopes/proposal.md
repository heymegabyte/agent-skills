# Verify full public error results

## Why

A size error with a private message or additional result fields passes the existing scorer. The HTTP matrix also ignores side channels. Optional schema patterns are not compiled when their field is absent.

## What Changes

- Reject diagnostics outside the reviewed public shape across the HTTP matrix and size fixtures.
- Check schema patterns and required field names before testing the sample.

## Impact

Offline test assertions change. Installed provider behavior and error formats remain unchanged.

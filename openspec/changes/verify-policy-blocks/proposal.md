# Preserve policy block identity and target bytes

## Why

A blank identity can borrow text from the next line. Metadata with a malformed digest currently looks like a legacy marker. UTF-8 replacement characters can silently rewrite unmanaged bytes on installation.

## What Changes

- Parse metadata one line at a time and support CRLF policy inputs while retaining source bytes for hashing.
- Reject broken digest declarations and ambiguous install arguments before writing.
- Exercise the CLI against isolated fixtures including malformed text and unmanaged bytes.

## Impact

Existing bare blocks remain upgradeable. Malformed inputs and ambiguous invocations return classified errors. No installed policies change.

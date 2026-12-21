## Why

A graph admission can consume its one-time marker before the validator output is parsed. A malformed response then strands the request. The admission reader also loads the entire file before enforcing its size limit.

## What changes

Reuse the bounded graph reader, reject invalid admission text and check the returned dispatch identity before consuming a request. Preserve single-use launch semantics and terminal receipts.

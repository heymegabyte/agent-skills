# Verify skill delivery across runtimes

## Why
A successful main workflow can coexist with an old private store, broken sibling references, missing OAuth and a worker report that never passed acceptance. These states need independent evidence.

## Changes and owners
- Release maintainer owns catalog boundaries, offline dependency packaging, private delivery receipts, operation routing and cost checks. Protect the last known working release and reject ambiguous inventory.
- Client maintainer owns a skills-only marketplace, client-specific read evidence, selection tests and import checks.
- Paperclip maintainer owns pinned pagination and preflight for skill policy, assignment, budget and connector identity.
- Orca maintainer owns execution-host qualification, durable dispatch reconciliation, evidence and teardown.

## Acceptance
Compare the two target catalogs, unpack each archive in isolation, verify relative links and exercise mismatched receipts. Exercise client, ownership and budget checks against both passing and failing fixtures. Verify real services independently when connected. Fixtures never constitute evidence of a live run. Keep customer data, private manifests, identities and secret material out of version control. Installation of the publisher on the private host is separate from changing its source.

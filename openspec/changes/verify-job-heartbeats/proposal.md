# Recover long-running jobs

## Why

The current recipe keeps the only job record in memory, equates poll count with elapsed time and deletes results during reads.

## What changes

Workflow polling SHALL use a stable operation identity and durable job record, enforce a deadline and attempt limit, and verify a successful result before returning.

## Impact

The architecture guides and catalog tests will use local fixtures and no production operations.

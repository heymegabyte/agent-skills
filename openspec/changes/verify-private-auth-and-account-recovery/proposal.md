## Why

A denied authentication write can expose query arguments through library logs, and a restore can revive deleted identity data. Auth delivery checks need explicit evidence for both.

## What changes

Extend the existing SSO and human sign-in rule with diagnostic redaction, in-flight sign-in tests and signed deletion replay. Route account closure requests to that rule through its existing core pack.

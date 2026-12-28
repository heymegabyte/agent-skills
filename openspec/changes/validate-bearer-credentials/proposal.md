# Validate bearer credentials before use

## Why

Twilio accepts values converted to strings during pattern matching. The OAuth caches also accept malformed bearer credentials, including control characters, before consumers construct an authorization header.

## What Changes

- Require string values for the Messaging key pair and access token.
- Reject malformed Bearer values before dispatch or storage. Preserve complete key pair precedence.
- Exercise client, Worker and stdio paths and verify recovery after invalid token responses.

## Impact

Callers with invalid credentials receive a local error. No provider call, credential rotation or deployment is required for verification.

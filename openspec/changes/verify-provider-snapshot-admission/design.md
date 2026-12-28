# Provider eligibility at intake

## Context

The status command and assignment receipts use different names for Antigravity. The conference has a separate Gemini family.

## Decisions

- Compare own boolean fields. Accept availability alone or successful installation and authentication together. Any explicit denial wins.
- Treat both Antigravity names as one family. Require agreement when both appear.
- Copy the snapshot before callbacks so later mutations cannot grant access. The snapshot describes intake and has no live revocation channel.

## Verification

Use isolated fixtures to test contradictory probes, missing evidence, alias agreement and callback mutation. Retain the trusted assignment checks for runs without snapshots.

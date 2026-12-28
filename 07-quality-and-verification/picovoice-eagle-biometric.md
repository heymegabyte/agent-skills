---
name: "Picovoice Eagle Voice Biometric"
description: "Review consent, enrollment and scoring for optional Picovoice Eagle speaker recognition on approved test audio."
updated: "2026-12-21"
---

# Picovoice Eagle Voice Biometric Pattern

## Scope

Use only authorized, consented audio for speaker recognition. Keep account access, recovery and consequential approvals independent. [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html) prohibits voice biometric comparison for authentication under that standard.

Minimize retained recordings and profiles, enforce tenant isolation, protect storage and verify deletion. Confirm legal requirements, vendor terms, activation traffic and retention before enabling capture.

## Integration

- Check the installed `@picovoice/eagle-node` version and supported platform. Load the access key from protected runtime configuration. Keep credentials and profiles out of logs.
- Record the engine and profile format version. Do not silently substitute an ONNX or MFCC result for an unavailable Eagle model. Mark affected checks unavailable.

## Enrollment and scoring

1. Use the installed profiler's sample rate and required frame length. Supply single-channel signed 16-bit PCM. Reject malformed samples and resample explicitly where necessary.
2. Enroll distinct utterances from one participant until progress reaches 100%. Handle feedback and insufficient audio. Export the SDK profile in its supported format and preserve its identity.
3. Initialize recognition with compatible profiles in known order. Use the recognizer's own frame length. Match each per-frame score to its profile and reject missing or invalid outputs.
4. Evaluate false matches and misses on separate consented recordings under representative noise. Document aggregation and thresholds. A single peak does not establish identity.
5. Release profiler and recognizer in cleanup paths. Test interrupted enrollment, revoked access and incompatible profile versions.

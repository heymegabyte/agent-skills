- [x] Reproduce missing guidance in all three entries and check installed lifecycle behavior.
- [x] Update the canonical procedure and regenerate portable copies.
- [x] Check strict OpenSpec, discovery, routing, compatibility and negative controls.

## Verification

- The installed 2026.1207.0 policy reproduced the displayed status across two ten-agent reads. Forty checks with omitted fields stayed unverified.
- All three entries failed before the guidance landed. Review caught an overly broad capacity check. The revised tests check the handoff section directly.
- Passed 63 Node tests, four routing tests, both generator checks and strict change validation. OpenCode 1.19.4 and 1.19.5 found the pinned skill in temporary homes on macOS and Ubuntu.
- Existing vendor entries survived repeat installation. Managed host rollout and live assignments remain unverified.

## Why

- The Ubuntu profile and bootstrap guide conflict with the manual dispatch policy. A recorded CLI version or login cannot certify readiness on another host.
- The Linux setup script can publish repository changes and restart services. The old guide obscured those effects.

## What Changes

- Identify historical machine evidence and give each host an explicit readiness check.
- Describe bootstrap effects, current scheduling rules, recovery boundaries and evidence required before reuse.

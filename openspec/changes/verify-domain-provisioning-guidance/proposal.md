## Why

The bootstrap guides mix incompatible DNS configurations, expose alternate endpoints and treat hostname creation as readiness. A quota, certificate or ownership failure can leave traffic on the wrong service.

## What Changes

- Align scoped account inventory and release procedures across two rules and three guides.
- Give tenant claims a single owner and block traffic until DNS, certificate and ownership checks pass.
- Exercise both Worker configurations and the tenant lifecycle locally.

## Capabilities

### New Capabilities

- `verify-domain-provisioning-guidance` covers safe release configuration and evidence for customer hostname activation.

## Impact

Guidance and offline tests only. No registrar, DNS, provider or payment changes.

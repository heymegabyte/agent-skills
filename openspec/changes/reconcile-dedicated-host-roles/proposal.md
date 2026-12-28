# Proposal

## Why

The primary fleet instructions still send work to a retired VM and treat Omen as an inference host.
This can misroute Paperclip calls and compete with live Kasm desktops.

## What Changes

- Name Legion as the sole Paperclip controller and Omen as the physical Kasm host.
- Distinguish recovery records from live dispatch targets throughout the operator guides.
- Preserve private origins, human authentication, Coolify eligibility and cost controls.
- Test the current routing instructions against the December 28 host inventory.

## Capabilities

### New Capabilities

- `dedicated-host-roles` defines how operators select and verify the two service owners.

## Impact

The change affects operator instructions, machine profiles and documentation tests.
It adds no schedules, registrations, credentials, grants or live service mutations.

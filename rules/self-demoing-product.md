---
last_reviewed: 2026-11-11
superseded_by: null
name: "self-demoing-product"
priority: 2
pack: "design"
triggers:
  - "onboarding"
  - "empty state"
  - "first run"
  - "demo"
---

# The Self-Demoing Product

Offer a working sample through the real product interface so a new user can see the result before setup.

## The rule

- Seed clearly labeled synthetic data in a separate workspace. Keep sample actions out of billing, production writes, messaging and customer analytics.
- Enforce isolation on the server. Verify direct requests cannot cross the demo boundary. Discard sample state on reset.
- Show the first useful action in empty states. Offer an immediate path to real work without copying sample content or implying a real outcome.

- Provide start, pause, skip, restart and accessible keyboard controls. Never hijack focus, cancel an in-progress edit or autoplay sound.
- Respect reduced motion and provide a manual path through the same steps. Make the demo available later through help or the command menu.

## Verification

- Exercise the same components and permitted workflows as the application. Remove steps that no longer work.
- Test fresh, dismissed, resumed, reset and real-account states. Verify no external side effects and distinguish simulated results from live proof.

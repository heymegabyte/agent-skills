# Bound the lifetime of the optional animation

## Why

The sample registered global listeners after closing and provided no reduced motion behavior.

## What changes

The overlay SHALL honor the feature flag, pause on request, avoid automatic motion under reduced motion and release resources on dismissal.

## Impact

Exercise the published example with local synthetic controls and a Chromium fixture.

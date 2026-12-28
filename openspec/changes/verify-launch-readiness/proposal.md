# Verify the release before launch communications

## Why

The prior sequence announced a launch before exercising production journeys. A delay and a few lines of XML could pass despite an old deployment or broken sitemap.

## What changes

Require current release evidence and a final readback. Replace the retired ping with a scoped request builder. Record discovery, notification and delivery independently.

## Impact

The launch guide, checklist and offline examples rely on structured observations from the consuming project. No external action is required to test the decision.

# Verify design and motion release checks

## Why

The guide references absent validators, intercepts linked images, overwrites unrelated modal styles and rejects valid listings whose count stays constant. Motion metadata promises effects that the skill treats as optional.

## What Changes

- Replace assumed scripts with observable acceptance criteria tied to the shared components.
- Exercise gallery selection, scroll restoration and motion budgets with offline tests of the published examples.
- Check both guides against browser and accessibility references by section.

## Impact

The two build-breaking guides and their Node tests change. Product repositories retain responsibility for browser runs against their deployed components.

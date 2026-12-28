# Route portable skills

## Why

The repository has 27 root skills and 22 additional public directories under skills. The offline router indexes only root entries and rules. The local research adapter rejects portable paths.

## What Changes

- Add direct portable sources to the same snapshot as root skills. Retain canonical IDs for aliases and ignore nested provider-specific copies.
- Support explicit skill mentions and preserve trigger selection without promoting portable metadata to unconditional global guidance.
- Load portable matches in the local adapter with the existing root containment checks.

## Impact

Offline metadata refresh and persistent indexes include more entries. No provider interaction is required to discover or route local skills. Recheck trigger selection, index integrity and publication after invalid inputs.

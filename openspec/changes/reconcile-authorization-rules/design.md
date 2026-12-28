## Context

Browser access and provider status are observable independently of action approval. A coordinator can review evidence without owning execution.

## Decisions

Keep existing routing metadata and provider roles. Check the target and authority before acting. Preserve independent progress and report unresolved scope with a verified checkpoint.

## Risks

Text checks can detect guidance drift but cannot verify a live client. Run catalog and routing checks alongside a manual review of the instructions.

## Scope

Use the same discovered skills and validated pack declarations for all reports. The graph covers rules and helpers too. Named extensions belong in the full skill inventory and do not need a pack. A valid rules-only pack has zero skills. Reject unknown packs.

## Budget semantics

Count a skill once across the catalog and once in each applicable pack subtotal. Use a single standalone positive marker outside fenced examples. Report ambiguous markers as invalid. Preserve exact integer totals and never estimate costs from missing declarations.

## Graph semantics

Shared membership is symmetric. A clique says nothing about execution dependencies or cycles. Use one edge per unordered pair and scope nodes, labels, counts and review hints to the selected packs.

## Verification

Exercise cross-listed skills, rules-only packs, invalid inputs, fence examples, large totals, graph endpoints and a Graphviz parse of the frontend sample. Check all packs against their declarations.

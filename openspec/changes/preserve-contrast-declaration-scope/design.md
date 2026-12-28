## Variable resolution

Keep root definitions separate from ambiguous document-wide definitions. Resolve an inherited root value and its fallback against root variables only. Preserve cycle detection within each scope. Direct references with competing definitions remain unresolved.

## Typography

Record unknown size and weight for a winning font shorthand. Respect important declarations and later longhands. If a ratio passes for both sizes, use the conservative normal-text classification. If it fails for both, report failure. Between those thresholds require rendered evidence when size is unknown.

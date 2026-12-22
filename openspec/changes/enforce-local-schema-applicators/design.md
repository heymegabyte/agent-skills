## Decisions

Use isolated branch diagnostics for choices, conditions and contains. Preserve errors from independent sibling constraints. Evaluate tuple positions before the remaining items and keep prefix evaluation local to its schema.

Use Unicode code points for length limits. Check every matching property pattern before deciding whether a property is additional. Compare finite decimal multiples using integer coefficients and powers of ten to avoid floating division errors.

Track the properties and array positions evaluated by successful branches at each instance location. Keep annotations from failed alternatives out of the enclosing evaluation.

Index embedded schema resources by identifier and anchor. Resolve pointers within the selected resource and dynamic anchors through the active scope. Reject unresolved references even in negated branches. Guard recursion by schema and instance path so child traversal can progress.

## Limits

The validator covers a subset of Draft 2020-12. It does not resolve references outside the supplied document or recover precision already lost when parsing JavaScript numbers.

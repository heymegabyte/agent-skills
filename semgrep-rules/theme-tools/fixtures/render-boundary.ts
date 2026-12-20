// Example host adapter. Replace names with your own before enabling the rule.
type CheckedSpec = { root: string, elements: Record<string, unknown> }
declare function renderSpec(spec: CheckedSpec, theme?: string): unknown
declare function validateSpec(value: unknown): CheckedSpec

export function example(raw: string) {
  // ruleid: theme-render-unchecked-input
  const unchecked = renderSpec(JSON.parse(raw))
  // ruleid: theme-render-unchecked-input
  const themed = renderSpec(JSON.parse(raw), "dark")
  // ok: theme-render-unchecked-input
  const checked = renderSpec(validateSpec(JSON.parse(raw)))
  // ok: theme-render-unchecked-input
  const decoded: unknown = JSON.parse(raw)
  return [unchecked, themed, checked, decoded]
}

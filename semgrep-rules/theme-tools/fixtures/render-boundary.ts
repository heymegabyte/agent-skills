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

// Real @theme.tools/agent-ui json-render boundary (theme-json-render-unvalidated-cast).
interface JsonRenderNode {
  readonly component: string
  readonly props?: Readonly<Record<string, unknown>>
  readonly children?: readonly JsonRenderNode[]
}
declare function validateJsonRenderComponentTree(
  root: JsonRenderNode,
  catalog: readonly unknown[],
  maxAllowedDepth?: number,
): { valid: boolean }

export function renderTree(raw: string, catalog: readonly unknown[]) {
  // ruleid: theme-json-render-unvalidated-cast
  const unsafe = JSON.parse(raw) as JsonRenderNode
  // ruleid: theme-json-render-unvalidated-cast
  const unsafeAnnotated: JsonRenderNode = JSON.parse(raw)
  // ok: theme-json-render-unvalidated-cast
  const safe: unknown = JSON.parse(raw)
  // ok: theme-json-render-unvalidated-cast
  const result = validateJsonRenderComponentTree(safe as JsonRenderNode, catalog)
  return [unsafe, unsafeAnnotated, result]
}

declare function readPayload(): string
// ruleid: theme-json-render-unvalidated-cast
const nested = JSON.parse(readPayload()) as JsonRenderNode
// ruleid: theme-json-render-unvalidated-cast
const annotated: JsonRenderNode = JSON.parse(readPayload())
// ok: theme-json-render-unvalidated-cast
const documentation = 'JSON.parse(raw) as JsonRenderNode'
// ok: theme-json-render-unvalidated-cast
const exampleText = 'const node: JsonRenderNode = JSON.parse(raw)'
// ok: theme-json-render-unvalidated-cast
const structural = JSON.parse(readPayload()) as unknown
// ruleid: theme-json-render-unvalidated-cast
let mutable: JsonRenderNode = JSON.parse(readPayload())
// ok: theme-json-render-unvalidated-cast
const validatedNode: JsonRenderNode = validateNode(JSON.parse(readPayload()))
declare function validateNode(value: unknown): JsonRenderNode

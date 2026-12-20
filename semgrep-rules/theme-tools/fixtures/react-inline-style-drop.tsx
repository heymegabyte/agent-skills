declare const css: string

export function Band() {
  // ruleid: theme-react-inline-style-drop
  const dropped = <div><style>{css}</style><span>hi</span></div>
  // ok: theme-react-inline-style-drop
  const hoisted = <div><style precedence="default">{css}</style></div>
  // ok: theme-react-inline-style-drop
  const linked = <link rel="stylesheet" href="/band.css" />
  return [dropped, hoisted, linked]
}

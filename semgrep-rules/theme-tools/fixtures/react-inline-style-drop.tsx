declare const css: string
declare const attrs: { nonce: string }

export function Band() {
  // ruleid: theme-react-inline-style-drop
  const plain = <div><style>{css}</style><span>hi</span></div>
  // ruleid: theme-react-inline-style-drop
  const spaced = <style >{css}</style>
  // ok: theme-react-inline-style-drop
  const resource = <style href="band-theme" precedence="default">{css}</style>
  // ok: theme-react-inline-style-drop
  const ordered = <style precedence="default">{css}</style>
  // ok: theme-react-inline-style-drop
  const scoped = <style nonce="example">{css}</style>
  // ok: theme-react-inline-style-drop
  const spread = <style {...attrs}>{css}</style>
  // ok: theme-react-inline-style-drop
  const linked = <link rel="stylesheet" href="/band.css" />
  // ok: theme-react-inline-style-drop
  const example = '<style>{css}</style>'
  // ok: theme-react-inline-style-drop
  const hidden = <style hidden>{css}</style>
  // ok: theme-react-inline-style-drop
  const comment = <style>{/* no stylesheet */}</style>
  return [hidden, comment, plain, spaced, resource, ordered, scoped, spread, linked, example]
}

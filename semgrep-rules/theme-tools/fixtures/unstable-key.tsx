type Item = { id: string, label: string }
declare function Row(props: { key: string | number, title: string }): any

export function example(item: Item) {
  // ruleid: theme-react-unstable-key
  const random = <Row title={item.label} key={Math.random()} />
  // ruleid: theme-react-unstable-key
  const nested = <li key={Math.random()}>{item.label}</li>
  // ok: theme-react-unstable-key
  const stable = <Row key={item.id} title={item.label} />
  // ok: theme-react-unstable-key
  const unrelated = <li key={item.id} data-sample={Math.random()}>{item.label}</li>
  return [random, nested, stable, unrelated]
}

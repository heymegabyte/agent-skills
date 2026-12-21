type Item = { id: string, label: string }
declare function Row(props: { key: string | number, title: string }): null

export function example(item: Item) {
  // ruleid: theme-react-unstable-key
  const random = <Row title={item.label} key={Math.random()} />
  // ruleid: theme-react-unstable-key
  const nested = <li key={Math.random()}>{item.label}</li>
  // ok: theme-react-unstable-key
  const stable = <Row key={item.id} title={item.label} />
  // ok: theme-react-unstable-key
  const unrelated = <li key={item.id} data-sample={Math.random()}>{item.label}</li>
  // ruleid: theme-react-unstable-key
  const uuid = <Row key={crypto.randomUUID()} title={item.label} />
  // ruleid: theme-react-unstable-key
  const uuidNested = <li key={crypto.randomUUID()}>{item.label}</li>
  // ok: theme-react-unstable-key
  const sample = <li data-sample={crypto.randomUUID()} key={item.id} />
  // ok: theme-react-unstable-key
  const stored = <li key={item.id}>{item.label}</li>
  return [random, nested, stable, unrelated, uuid, uuidNested, sample, stored]
}

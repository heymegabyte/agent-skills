---
name: Technical Diagramming
description: Document architecture, request paths and data models with text, Mermaid, SVG and D2.
version: '2.1.0'
updated: '2026-12-14'
---

# Technical Diagramming

## Choose a format

- Use printable ASCII in terminals and plain text. Preserve whitespace and check wrapping in the target font. Unicode box drawing needs a compatible font and character widths.
- Keep Mermaid source in Markdown for review. Check the actual GitHub or GitLab preview. On GitHub a Mermaid block containing only `info` identifies the renderer version.
- Export SVG for scalable documents. Use PNG when a slide tool loses fonts or labels. Keep the editable source with the export.
- Use D2 when a separate layout pass helps. Keep an editable Excalidraw scene for team sketches.

## Portable text view

A client asks a Worker for one order. The Worker reads the order and its line items from D1. The caller already has permission to read that order.

```text
[Client] -- GET /orders/42 --> [Worker] -- read --> [D1]
[Client] <-- 200 or 404 ------ [Worker] <-- rows -- [D1]
```

## Mermaid views

Use `flowchart` for ownership boundaries, `sequenceDiagram` for message order and `erDiagram` for data relationships. Other entry points include `classDiagram`, `stateDiagram-v2`, `gantt` and `C4Context`. Check host support before choosing a specialized syntax.

### Request path

The client calls only the Worker. The Worker owns database access.

```mermaid
flowchart LR
    accTitle: Order lookup path
    accDescr: The client asks the Worker for order 42. Only the Worker reads D1.
    A[Client] -->|GET /orders/42| B[Worker]
    B -->|Read order and items| C[(D1)]
```

### Read outcomes

An existing order returns its items. A successful query with no matching order returns 404. A database error requires a separate error path.

```mermaid
sequenceDiagram
    accTitle: Order lookup outcomes
    accDescr: The Worker queries D1 and returns 200 for a matching order or 404 for no match.
    participant C as Client
    participant W as Worker
    participant D as D1
    C->>W: GET /orders/42
    W->>D: Read order and items
    D-->>W: Query result
    alt Order found
        W-->>C: 200 Order and items
    else No match
        W-->>C: 404 Order missing
    end
```

### Data relationships

In this example every placed order has one or more line items identified within the order. Each item references one product. A product may appear in zero or many items.

```mermaid
erDiagram
    accTitle: Placed order relationships
    accDescr: An order contains at least one line item. Each item references one product.
    ORDER ||--|{ LINE_ITEM : contains
    PRODUCT ||..o{ LINE_ITEM : supplies
```

## Reproduce the exports

Use a separate Node 24 documentation workspace with Chrome available to Puppeteer. Copy this guide there as `technical-diagramming.md`. Save the following block as `extract.mjs`. It accepts only this guide's three ordered fences and refuses to overwrite existing source files.

```js
import { readFileSync, writeFileSync } from 'node:fs';

const guide = readFileSync('technical-diagramming.md', 'utf8').replaceAll('\r\n', '\n');
const blocks = [...guide.matchAll(/^`{3}mermaid\n([\s\S]*?)^`{3}$/gm)].map((match) => match[1]);
const types = ['flowchart', 'sequenceDiagram', 'erDiagram'];
if (
  blocks.length !== types.length ||
  blocks.some(
    (body, i) =>
      body.split(/\s/, 1)[0] !== types[i] ||
      !/^ +accTitle: +\S/m.test(body) ||
      !/^ +accDescr: +\S/m.test(body),
  )
) {
  throw new Error('Invalid diagram set');
}
blocks.forEach((body, i) => writeFileSync(types[i] + '.mmd', body, { flag: 'wx' }));
```

Install the CLI once and keep the lockfile. Use `npm ci` for subsequent clean builds. Run the commands in a fresh output directory to avoid mixing earlier files with new results.

```bash
set -eu
npm install --save-dev --save-exact @mermaid-js/mermaid-cli@12.2.0
node extract.mjs
for name in flowchart sequenceDiagram erDiagram; do
  ./node_modules/.bin/mmdc -i "$name.mmd" -o "$name.svg" -t dark -b '#060610'
done
```

- For a raster export change the output extension to `.png`. Use Freeze for a picture of the source code or terminal output.
- For D2 save the following alternate request view as `lookup.d2` and run `d2 lookup.d2 lookup.svg`.

```d2
direction: right
Client -> Worker: GET /orders/42
Worker -> D1: Read order and items
```

## Review the result

- Compare labels, directions and cardinality with the running code and schema. Split a crowded view by question. Try top-to-bottom layout on narrow screens.
- Check each SVG for visible arrows, unclipped labels and readable contrast at its final size in both target themes. Use labels or line patterns alongside color.
- Give embedded images short alt text and keep the explanatory paragraphs nearby. Check the exported title and description after conversion.
- Route brand decisions to skill 09, interface design to skill 10 and generated illustration to the [media guide](SKILL.md).

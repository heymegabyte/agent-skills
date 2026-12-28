---
name: "Data Tables"
version: "3.1.0"
updated: "2026-12-14"
description: "React 19 table composition with theme.tools, Hono and D1 pagination, typed filtering, page selection, large datasets, server-side AG Grid integration, accessible exports, printing and dark themes."
---

# Data Tables

## React table setup

- Start with `@theme.tools/ui` and the table capabilities available in the pinned workspace. The reviewed `@theme-tools/ui` entry exports `TableScrollRegion`, `Input`, `Button` and `Badge`. Resolve the installed package name before importing.
- Use `<TableScrollRegion label="Customers">` around the shared semantic table. Supply a caption, labelled search, clear filters, visible sort state and a result count. Use stable row IDs when editing, sorting or changing pages.
- Check `@theme.tools/tables` before adding a grid engine. Its reviewed `/react` entry provides `buildReactViewModel`. A descriptor naming a future surface does not establish an exported React component.
- Keep reusable grid integration in theme.tools. For an existing licensed AG Grid installation, use the [React server-side datasource](https://www.ag-grid.com/react-data-grid/server-side-model-datasource/) inside that adapter. Match package versions and register only the required modules.
- Pass columns, endpoint and tenant-independent display preferences from the app. Keep row-model selection explicit. Start with [pagination](https://www.ag-grid.com/react-data-grid/server-side-model-pagination/) at 50 rows per page and a matching block size.

### Sorting and page selection

- In a semantic table, place a shared sort button inside each sortable `<th scope="col">`. Apply [aria-sort](https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/) to the primary sorted header only, with `ascending` or `descending`. Include the full order in visible text for multi-sort.
- Keep focus on the button after sorting. Announce the applied order and count in a persistent `role="status"` region when the latest response commits. Use the grid’s keyboard model for an interactive [grid](https://www.w3.org/WAI/ARIA/apg/patterns/grid/).
- Label the shared header checkbox “Select all selectable rows on this page”. Pass the current page’s selectable IDs, including rows outside the viewport. Display the total selected across pages.

```javascript
export function pageState(ids, selected) {
  const count = ids.filter(id => selected.has(id)).length;
  return {
    disabled: ids.length === 0,
    checked: count > 0 && count === ids.length,
    indeterminate: count > 0 && count < ids.length,
  };
}

export function setPage(ids, selected, checked) {
  const next = new Set(selected);
  for (const id of ids) {
    if (checked) next.add(id);
    else next.delete(id);
  }
  return next;
}
```

- Use `setSelected(previous => setPage(ids, previous, checked))` with the checkbox’s next checked value. Set the underlying input’s [indeterminate property](https://developer.mozilla.org/en-US/docs/Web/API/HTMLInputElement/indeterminate) on each update. Disable page actions while replacing rows.
- Clear selection on tenant, permission or filter changes. Recheck every selected ID on the server before acting. Keep “All matching” separate and show its scope and count before confirmation.
- With AG Grid’s [server-side selection](https://www.ag-grid.com/react-data-grid/server-side-model-selection/), use selection state for unloaded rows. Its built-in select-all covers the entire dataset. Offer a custom page control only when the full page is available.

### Request lifecycle

1. Debounce search, reset pagination and replace stale caches when filters, tenant or sort change. [Quick Filter](https://www.ag-grid.com/react-data-grid/filter-quick/) only searches client-side data. Send the search text to the Worker for server-backed results.
2. Use `offset = startRow` and `limit = endRow - startRow` for a bounded block. Require safe integers, a nonnegative offset and 1–200 rows. Map supported grid column IDs, operators and typed values to the contract below. Disable unsupported operators in the UI.
3. Maintain cancellation per request and a generation number per query. Discard superseded results while allowing concurrent blocks of the same query. Abort outstanding requests when the adapter unmounts.
4. Check HTTP status and validate the JSON response before updating state. In the server-side adapter, complete current requests with `params.success({ rowData: rows, rowCount: totalCount })` or `params.fail()`. Display retry and empty states separately.

## Hono server-side pagination API

Use `POST /api/data/query` for structured filters and `application/json`. If retaining a bookmarked GET route, parse its query fields into the same schema. Reject malformed input with 400. See [Hono validation](https://hono.dev/docs/guides/validation) and [Zod schemas](https://zod.dev/api).

The following shared adapter example assumes one currency per result set, integer minor units and fixed-width UTC timestamps stored in `toISOString()` format. Search covers name and email. Text equality uses the column collation. The status filter accepts a set. The date range is half-open. Convert the user’s selected local dates to explicit UTC bounds before sending.

```typescript
import { z } from 'zod/v4';

const columns = {
  id: 'id', name: 'name', email: 'email', status: 'status',
  amount: 'amount_minor', createdAt: 'created_at',
} as const;

const querySchema = z.strictObject({
  offset: z.number().int().nonnegative().default(0),
  limit: z.number().int().min(1).max(200).default(50),
  search: z.string().trim().max(120).default(''),
  sort: z.array(z.strictObject({
    colId: z.enum(['id', 'name', 'email', 'status', 'amount', 'createdAt']),
    sort: z.enum(['asc', 'desc']),
  })).max(3).refine(keys => new Set(keys.map(key => key.colId)).size === keys.length,
    'Duplicate sort column').default([]),
  filters: z.array(z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('text'), column: z.enum(['name', 'email']),
      op: z.enum(['contains', 'equals', 'startsWith']), value: z.string().min(1).max(120) }),
    z.strictObject({ kind: z.literal('amount'), op: z.enum(['equals', 'greaterThan', 'lessThan']),
      value: z.number().int() }),
    z.strictObject({ kind: z.literal('status'),
      values: z.array(z.enum(['active', 'inactive', 'pending'])).min(1).max(3) }),
    z.strictObject({ kind: z.literal('createdAt'), from: z.iso.datetime(), until: z.iso.datetime() }),
  ])).max(8).default([]),
});

function planPage(tenantId: string, input: unknown) {
  const q = querySchema.parse(input);
  const where = ['tenant_id = ?'];
  const values: (string | number)[] = [tenantId];
  if (q.search) {
    where.push('(instr(lower(name), lower(?)) > 0 OR instr(lower(email), lower(?)) > 0)');
    values.push(q.search, q.search);
  }
  for (const f of q.filters) {
    if (f.kind === 'text') {
      const col = columns[f.column];
      where.push(f.op === 'equals' ? `${col} = ?` :
        `instr(lower(${col}), lower(?)) ${f.op === 'contains' ? '> 0' : '= 1'}`);
      values.push(f.value);
    } else if (f.kind === 'amount') {
      const op = { equals: '=', greaterThan: '>', lessThan: '<' }[f.op];
      where.push(`amount_minor ${op} ?`);
      values.push(f.value);
    } else if (f.kind === 'status') {
      where.push(`status IN (${f.values.map(() => '?').join(', ')})`);
      values.push(...f.values);
    } else {
      const from = new Date(f.from).toISOString();
      const until = new Date(f.until).toISOString();
      if (from >= until) throw new RangeError('Invalid date range');
      where.push('created_at >= ? AND created_at < ?');
      values.push(from, until);
    }
  }
  const order = q.sort.map(s => columns[s.colId] + (s.sort === 'asc' ? ' ASC' : ' DESC'));
  if (!q.sort.some(s => s.colId === 'id')) order.push('id ASC');
  const scope = ' FROM items WHERE ' + where.join(' AND ');
  return {
    count: 'SELECT COUNT(*) AS total' + scope,
    rows: 'SELECT id, name, email, status, amount_minor AS amount, created_at AS createdAt' +
      scope + ' ORDER BY ' + order.join(', ') + ' LIMIT ? OFFSET ?',
    countArgs: values,
    rowArgs: [...values, q.limit, q.offset],
  };
}
```

- Check read permission before invoking `planPage`. Supply the tenant from verified server context. Catch validation and date range errors as 400. Apply field-level access rules to projection, search, sort, filters and export together.
- Use [D1 prepared statements](https://developers.cloudflare.com/d1/worker-api/prepared-statements/) with the corresponding argument arrays. Submit count and page in one [D1 batch](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch). Return `{ rows, totalCount }` even for an empty page.
- Index by tenant, common sort key and ID. Profile representative filters, including large tenants. SQLite’s built-in case folding has limits. For multilingual substring search, use an indexed search service with the required locale support.

## Column definition patterns

| Column | Display and interaction |
| --- | --- |
| ID | Stable row key, hidden from the default view and omitted from exports unless requested. |
| Name and email | Flexible width, text search and a visible label for the primary link. Restrict personal data to authorized views. |
| Status | Use a text `Badge` and a multi-select status filter. Preserve a readable unknown state. |
| Amount | Format minor units with `Intl.NumberFormat` and currency-specific precision. Distinguish zero from missing values. |
| Created | Format via `Intl.DateTimeFormat` in the chosen time zone. Retain the UTC value for sorting. |
| Actions | Use a shared `Button` with a row-specific accessible name. Disable sorting, filtering and exporting this column. |

- Keep [column definitions](https://www.ag-grid.com/react-data-grid/column-definitions/) stable. Render React nodes and plain text. Preserve focus after editing and announce sorting or validation changes.
- For [CSV](https://www.ag-grid.com/react-data-grid/csv-export/) and [Excel](https://www.ag-grid.com/react-data-grid/excel-export/), distinguish selected, loaded and all matching rows. Generate complete exports on the server with the same authorized filters and order. Check Excel licensing before exposing the action.
- Use a tested spreadsheet writer with explicit text cells for untrusted values and a formula-safe CSV policy. Quote separators, quotes and line breaks. Double embedded quotes in quoted fields. Test a full export when the grid has loaded just one block, including text with commas and embedded line breaks.

## Infinite scroll

- For continuous scrolling, trial 100-row blocks, ten cached blocks and a 20-row buffer. Keep pagination available as an alternative. Profile scroll latency, memory and the 100,000-row case before changing defaults.
- For an existing server-side model keep its datasource. The [Infinite Row Model](https://www.ag-grid.com/react-data-grid/infinite-scrolling/) uses a separate callback contract. Avoid mixing those APIs.
- Use a stable cursor including the tie-breaker for deep sequential reads on changing datasets. Reset cursors on query changes. Retain an accessible paginated route and an explicit end-of-results message.

### Sequential reads

Use a separate sequential endpoint for this fixed status filter and ascending order. Random block requests still need the offset contract above. Require non-null immutable keys, unique IDs within each tenant and an index on `(tenant_id, status, created_at, id)`.

```sql
SELECT id, created_at AS createdAt FROM items
WHERE tenant_id = ? AND status = ?
ORDER BY created_at, id LIMIT ?;
```

Bind the verified tenant, validated status and bounded page size. For subsequent pages insert the last displayed pair before the limit in the bindings. The [row comparison](https://www.sqlite.org/rowvalue.html) advances through tied timestamps.

```sql
SELECT id, created_at AS createdAt FROM items
WHERE tenant_id = ? AND status = ? AND (created_at, id) > (?, ?)
ORDER BY created_at, id LIMIT ?;
```

Bind cursors to the active query and reject incomplete or mismatched pairs. A short page ends the sequence. After a full page allow an empty final response. Concurrent writes can change membership between requests. Materialize a snapshot when an export must reflect one instant.

## Print layout

- Render a bounded semantic print view with the current sort, filters, caption and repeated table headers. Show the printed range. Await the rendered rows and `document.fonts.ready` before invoking `window.print()`.
- AG Grid [print layout](https://www.ag-grid.com/react-data-grid/printing/) requires the client-side model. Use a separate server-generated report for large results. Use `afterprint` to restore the view and focus after preview closes. It does not confirm a successful print.

## Dark-first theming

- Map shared background, foreground, border, accent and focus tokens to the installed [theming API](https://www.ag-grid.com/react-data-grid/theming/). Preserve the dark canvas and cyan accent. Keep sort arrows and focus outlines visible in forced colors. Check print contrast separately.
- Test keyboard sorting, filter clearing, horizontal overflow, row actions, narrow viewports, forced colors and reduced motion. Verify [caption and header relationships](https://www.w3.org/WAI/tutorials/tables/) with a screen reader.
- Check empty, loading, retry, zero amounts, duplicate sort values, malformed filters, cross-tenant isolation and a slow response arriving after search changes.

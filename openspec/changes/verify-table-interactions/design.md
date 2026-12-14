# Scope selection and paging

Keep the shared adapter and the [previous component review](../review-react-components/verification.md#data-tables). Local Zod 3.25.76 lacked the root ISO helper used by the planner. The explicit v4 entry worked with the installed package. Search now uses the documented email field alongside name. The prior description column was absent from the displayed schema.

## Section research

### 06-build-and-slice-loop/data-tables.md

- Lines 1–17. Compose a semantic shared table or an existing licensed adapter. [Table structure](https://www.w3.org/WAI/tutorials/tables/), [datasource](https://www.ag-grid.com/react-data-grid/server-side-model-datasource/), [pagination](https://www.ag-grid.com/react-data-grid/server-side-model-pagination/).
- Lines 18–23. Make sorting keyboard operable and announce the committed order. [Sortable headers](https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/), [grid navigation](https://www.w3.org/WAI/ARIA/apg/patterns/grid/), [status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html).
- Lines 24–43. Derive mixed state from current page IDs and copy the selection. [React state](https://react.dev/learn/updating-objects-in-state), [checkbox state](https://developer.mozilla.org/en-US/docs/Web/API/HTMLInputElement/indeterminate).
- Lines 44–47. Scope the checkbox to known IDs and separate whole-result selection. [Functional updates](https://react.dev/reference/react/useState), [server-side selection](https://www.ag-grid.com/react-data-grid/server-side-model-selection/).
- Lines 48–54. Preserve independent blocks while replacing stale queries. [Quick filter](https://www.ag-grid.com/react-data-grid/filter-quick/), [abort](https://developer.mozilla.org/en-US/docs/Web/API/AbortController), [callbacks](https://www.ag-grid.com/react-data-grid/server-side-model-datasource/).
- Lines 55–88. Use typed filters, a v4 import and unique sort keys. [Hono](https://hono.dev/docs/guides/validation), [Zod entry points](https://zod.dev/library-authors), [schema API](https://zod.dev/api).
- Lines 89–117. Bind typed values and keep text lookup and timestamp bounds explicit. [Functions](https://www.sqlite.org/lang_corefunc.html), [binding](https://developers.cloudflare.com/d1/worker-api/prepared-statements/).
- Lines 118–134. Reuse predicates and break ties before applying the page window. [Ordering](https://www.sqlite.org/lang_select.html), [batch](https://developers.cloudflare.com/d1/worker-api/d1-database/), [indexes](https://developers.cloudflare.com/d1/best-practices/use-indexes/).
- Lines 135–146. Preserve numeric and date semantics while formatting. [Columns](https://www.ag-grid.com/react-data-grid/column-definitions/), [money](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat), [timestamps](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat).
- Lines 147–149. Check export scope and quote embedded delimiters. [CSV format](https://www.rfc-editor.org/rfc/rfc4180), [CSV export](https://www.ag-grid.com/react-data-grid/csv-export/), [Excel export](https://www.ag-grid.com/react-data-grid/excel-export/).
- Lines 150–155. Keep paging available and respect row model differences. [Infinite scrolling](https://www.ag-grid.com/react-data-grid/infinite-scrolling/), [pagination](https://www.ag-grid.com/react-data-grid/server-side-model-pagination/).
- Lines 156–166. Start from a bounded, ordered query with a composite index. [Planner](https://www.sqlite.org/queryplanner.html), [limits](https://www.sqlite.org/lang_select.html).
- Lines 167–175. Resume on a tuple and account for writes between pages. [Row values](https://www.sqlite.org/rowvalue.html), [transactions](https://www.sqlite.org/lang_transaction.html).
- Lines 176–180. Print a bounded report after layout and restore focus on return. [Printing](https://www.ag-grid.com/react-data-grid/printing/), [fonts](https://developer.mozilla.org/en-US/docs/Web/API/Document/fonts), [afterprint](https://developer.mozilla.org/en-US/docs/Web/API/Window/afterprint_event).
- Lines 181–185. Test high contrast and narrow views with actual controls. [Theming](https://www.ag-grid.com/react-data-grid/theming/), [forced colors](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors), [reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html).

### tests/table-interactions.test.mjs

- Lines 1–19. Execute the actual fenced module and assert the number of examples. [Node test runner](https://nodejs.org/api/test.html), [module URLs](https://nodejs.org/api/esm.html).
- Lines 20–40. Verify empty, mixed and complete pages and retention of prior state. [Checkbox state](https://developer.mozilla.org/en-US/docs/Web/API/HTMLInputElement/indeterminate), [state updates](https://react.dev/reference/react/useState).
- Lines 41–58. Exercise both SQL statements with tied keys, unrelated tenants and statuses and an empty final page. [SQLite binding](https://nodejs.org/api/sqlite.html), [tuple ordering](https://www.sqlite.org/rowvalue.html).

## Verification boundary

Three Node tests first failed because the examples were absent. All passed after implementation. A separate local check executed the TypeScript planner with installed Zod and SQLite for email lookup, zero amounts, count parity and duplicate sort rejection. Consumer checks still cover D1, grid licensing, rendered interaction, assistive technology and print preview.

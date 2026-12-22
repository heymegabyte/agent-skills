# Canonical Plate/Slate Document & Inline Authoring (`G01–G30`, `H01–H30`)

Check the installed `@theme.tools/blog/editor` and `@theme.tools/blog/inline-authoring` exports. The following names describe site requirements. Verify each with document round trips and a public network trace.

## 1. Single Canonical Plate Document (`G01–G02`, `H01–H03`)

Every article revision stores a single `ValidatedPlateDocument` (`PlateBlockNode[]` validated by Zod v4 in jitless mode):

- **Public Readers (`ArticleStaticRenderer`)**: Renders complete semantic HTML (`<article>`, `<figure>`, `<table>`, `<details>`, `<ol>`, JSON-LD `BlogPosting`) with **zero Plate/Slate editor runtime** downloaded (`H03`).
- **Authorized Editors (`PlateArticleAuthoringShell`)**: Lazy-loaded via `React.lazy(() => import("./LazyPlateEditor"))` only when an authenticated site member with `author`, `editor`, `publisher`, or `owner` role clicks `+ New article` or `Edit Article in Plate`.

## 2. Supported Plate Block & Inline Node Types (`F01`, `G06–G14`)

- **Block Nodes**: `h2`, `h3`, `h4`, `p`, `blockquote`, `ul`, `ol`, `code_block`, `callout` (`note`, `tip`, `important`, `warning`, `caution`, `tldr`, `methodology`), `figure`, `chart`, `comparison_table`, `calculator`, `sequence`, `disclosure`.
- **Inline nodes**. Store Slate text leaves as `{ text: "example" }` with optional marks. Give links and citations text descendants in `children`, including an empty text child for void elements. Validate link schemes and citation `claimId`, `sourceId` and `evidenceId` after normalization.

## 3. Prominent `+ New article` Homepage Button (`G04–G05`)

- `BlogHomepageNewArticleButton` (`data-testid="new-article-button"`) renders prominently on `/blog` **only** when `canUserWriteDraft(user, siteId)` returns `true`.
- Anonymous visitors and signed-in non-members (`role: "viewer"`) never see the button. Non-members receive an explicit read-only notice (`data-testid="editorial-access-denied-notice"`).
- Validate active membership, site, article and action on the server for every read of private drafts and every write. Test forged requests across tenants.

## 4. Immutable Publish Pointer & Optimistic Concurrency (`G16–G25`)

- Published articles are selected by `ArticleRecord.publishedRevisionId`. Editing creates a new draft `ArticleRevision` (`latestDraftRevisionId`) and never mutates the live public revision until publish succeeds.
- Compare `expectedBaseRevisionId` atomically on save. On mismatch return `STALE_BASE_REVISION`, preserve unsaved changes and require reconciliation before retry.
- Keep sensitive drafts out of `localStorage`. If offline storage is approved, scope by tenant, site, user, article and base revision. Clear on logout or account change. Treat restored data as untrusted (`G18`, `K22`).

---
name: "Rich Text Editor"
version: "3.0.0"
updated: "2026-12-21"
description: "Compose a React 19 editor with shared theme.tools controls, Editor.js block tools, validated versioned D1 storage, Hono endpoints and accessible server rendering."
---

# Rich Text Editor

## React editor adapter

- Compose the React 19 + Vite page from `@theme.tools/ui`. In workspaces publishing `@theme-tools/ui`, use that verified package name. Use its `Card` and `Button` for the frame and Save action.
- Check the catalog for an existing editor. If Editor.js is needed, maintain the reusable adapter in theme.tools. Consumers supply the document, capabilities, upload policy and persistence callbacks.
- Server-render the article or a labelled loading state. Import Editor.js and its tools only after mounting. Each instance owns a separate holder. Keep React children outside the engine-owned node.

The following React effect belongs inside the shared adapter. `options` is a stable object containing the initial document, placeholder, read-only setting and tool map. `editorRef` holds the active editor. Keep callbacks stable and change the component key only when switching documents.

```tsx
useEffect(() => {
  const host = holderRef.current;
  if (!host) return;
  const mount = document.createElement('div');
  host.append(mount);
  let disposed = false;
  let ready: import('@editorjs/editorjs').default | undefined;

  async function start() {
    const { default: EditorJS } = await import('@editorjs/editorjs');
    if (disposed) return;
    const instance = new EditorJS({ ...options, holder: mount });
    try {
      await instance.isReady;
    } catch (error) {
      instance.destroy?.();
      throw error;
    }
    if (disposed) {
      instance.destroy();
      return;
    }
    ready = instance;
    editorRef.current = instance;
    onReady();
  }

  void start().catch(error => {
    if (!disposed) onError(error);
  });
  return () => {
    disposed = true;
    if (editorRef.current === ready) editorRef.current = null;
    ready?.destroy();
    mount.remove();
  };
}, [options, onReady, onError]);
```

- Disable Save before readiness, while saving and in read-only mode. Await `editor.save()`, validate the result and persist it. Emit the saved revision only after the server accepts it. Keep the draft on failures.
- Do not remount after each keystroke. Track edits made during a save and leave newer edits dirty. Prompt before replacing an unsaved document. Test development Strict Mode setup, cleanup and retry after a failed import.
- Configure headings 2–4, paragraphs, ordered/unordered/check lists, images, embeds, tables, code, quotes and delimiters. Enable inline code and marker tools only where the renderer supports them.
- For the image tool, route `byFile` to `/api/uploads/direct` and `byUrl` to `/api/uploads/fetch-url` when supported. Validate access, media type and size. Restrict remote imports to approved public image sources through the existing media service.
- Accept an upload only after receiving `{ "success": 1, "file": { "url": "https://cdn.example.com/image.webp" } }` from the service. Preserve the draft on upload failure. Never embed an access token in the document.
- Enable only approved YouTube, Vimeo and CodePen embeds. Confirm each enabled tool supports read-only mode or display the server-rendered article instead.

- Exercise rejection during tool initialization and unmount during import. Verify that a late promise cannot replace the active editor or mark it ready.

See [React effects](https://react.dev/reference/react/useEffect), [Editor.js configuration](https://editorjs.io/configuration/), [cleanup](https://editorjs.io/destroyer/) and [image transport](https://github.com/editor-js/image).

## Block JSON format

Persist the complete [OutputData](https://editorjs.io/saving-data/) returned by the installed editor. Its `version` describes the editor. Store content revisions and any application schema version separately. This abbreviated fixture illustrates [nested list data](https://github.com/editor-js/list).

```json
{
  "time": 1714000000000,
  "version": "2.29.1",
  "blocks": [
    { "type": "header", "data": { "text": "Getting started", "level": 2 } },
    { "type": "paragraph", "data": { "text": "Use <mark>Save</mark> to keep a draft." } },
    { "type": "list", "data": { "style": "unordered", "meta": {}, "items": [
      { "content": "Review the draft", "meta": {}, "items": [] }
    ] } },
    { "type": "image", "data": { "file": { "url": "https://cdn.example.com/image.webp" }, "caption": "Draft preview" } },
    { "type": "code", "data": { "code": "const count = 0;" } },
    { "type": "quote", "data": { "text": "Ship it.", "caption": "Reviewer", "alignment": "left" } },
    { "type": "table", "data": { "withHeadings": true, "content": [["Name", "Role"], ["Brian", "SE"]] } }
  ]
}
```

- Maintain a Zod 4 discriminated union keyed by the configured tool names. Validate each block’s fields, optional ID, text length, heading level, list depth, media URL and table dimensions. Bound request bytes and total blocks before expensive processing.
- Migrate older lists of strings to item objects before validation. Keep the original version available for rollback. Preserve unknown tools in stored history and flag them for migration before editing or publishing.
- Validate persisted documents again when loading. Keep fixture round trips for all installed plugins, including optional metadata and inline formatting.

## D1 schema for content storage

Use one immutable row per tenant, entity and revision. Mirror the primary key and checks in the project’s Drizzle migration. Backfill verified tenant ownership and reconcile duplicate legacy versions before enforcing uniqueness.

```sql
CREATE TABLE content_blocks (
  tenant_id TEXT NOT NULL,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('post', 'page', 'doc')),
  entity_id TEXT NOT NULL,
  revision INTEGER NOT NULL CHECK (revision > 0),
  document TEXT NOT NULL CHECK (json_valid(document)),
  updated_by TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (tenant_id, entity_type, entity_id, revision)
);
```

## Hono API for save and load

1. On `GET` and `PUT /api/content/:type/:id`, verify session and entity permission. Derive tenant and actor from the server. Use [Hono validation](https://hono.dev/docs/guides/validation) for route fields and JSON.
2. On GET, bind tenant, entity type and ID. Read `document, revision` with `ORDER BY revision DESC LIMIT 1`. Return 404 for a missing document. Keep drafts private and read public articles from the published revision only.
3. On PUT, require `{ document, expectedRevision }`. Validate the document and a nonnegative integer revision. Use zero for creation. Bind the six numbered parameters below in order. Check the returned row before reporting success.

```sql
INSERT INTO content_blocks
  (tenant_id, entity_type, entity_id, revision, document, updated_by)
SELECT ?1, ?2, ?3, ?4 + 1, ?5, ?6
WHERE ?4 = COALESCE((
  SELECT MAX(revision) FROM content_blocks
  WHERE tenant_id = ?1 AND entity_type = ?2 AND entity_id = ?3
), 0)
RETURNING revision;
```

4. Bind tenant, type, ID, expected revision, serialized document and actor via [D1 prepared statements](https://developers.cloudflare.com/d1/worker-api/prepared-statements/). A missing [RETURNING](https://www.sqlite.org/lang_returning.html) row means a stale revision. Respond 409, retain local changes and offer compare/reload.
5. Return the accepted revision, invalidate the draft view and verify the new content survives reload. Test two saves against one revision and two tenants sharing the same entity ID.

## Server-side block renderer for SEO

- Render the validated published document through React SSR in the shared blog renderer. Keep the page title as the only H1. Render H2–H4 via a fixed map and paragraphs as text nodes.
- Parse inline markup into an allowlisted tree for emphasis, links, inline code and highlighting. Drop unsupported attributes, validate link destinations and render plain text on parse failure. Follow [React’s HTML guidance](https://react.dev/reference/react-dom/components/common#dangerously-setting-the-inner-html).
- Render nested lists recursively with bounded depth. Use `ol`, `ul` and labelled read-only check states. Preserve quote captions, code whitespace, delimiters and table headers with scopes.
- Render images with verified sources, dimensions, author-supplied alt text and optional captions. Reserve empty alt for decorative media. Lazy-load offscreen images and provide a titled, consent-aware embed or a link fallback.
- Compare the hydrated preview and response HTML for each block, keyboard navigation, empty documents and unsupported legacy content. Verify a text-only request sees the article before client JavaScript loads.

## Custom block creation

- Follow the [Editor.js Tools API](https://editorjs.io/tools-api/). Register a stable key such as `alert`, a toolbox title and a locally maintained icon. The constructor receives data, read-only state and tool configuration.
- For an alert, validate severity against a closed set and persist a bounded plain-text message. Render an element with `textContent` and enable editing only when permitted. Use shared theme tokens for severity with a visible text label.
- Return serializable fields from `save(element)`. Reject blank messages in `validate`. Declare read-only support only after testing it. Clean up listeners in `destroy`.
- Add the corresponding schema, migration, preview and server renderer together. Test insertion, save, reload, read-only output, invalid data and removal before enabling the tool.

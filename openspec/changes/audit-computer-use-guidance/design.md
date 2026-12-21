## Design

Use [tool discovery](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) and
[driver permissions](https://cua.ai/docs/cua-driver/guides/permissions) to distinguish capability from authorization.
Route web checks through [Browser Run](https://developers.cloudflare.com/browser-run/) or isolated headless tests.
Require a new observation when focus, dialogs or the requested effect change.

Pair [visual comparison](https://playwright.dev/docs/test-snapshots) with
[observable assertions](https://playwright.dev/docs/test-assertions) and identify the limits of [automated accessibility tests](https://playwright.dev/docs/accessibility-testing).
Use synthetic examples to test whether the guide distinguishes a completed download from an unresolved action.
Document checks cannot establish live driver permissions, assistive technology behavior or actual user outcomes.

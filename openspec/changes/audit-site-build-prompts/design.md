## Decisions

- Treat imported content as [untrusted data](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html). Validate it before use and separate research from release authority.
- Preserve the master prompt delimiter, manifest example and public verification anchor. Exercise the typed example through the existing importer serializer and parser.
- Keep the first render readable and apply [WCAG 2.2](https://www.w3.org/TR/WCAG22/) to focus, targets and motion. Provide a keyboard-operated gallery.
- Publish [localized alternatives](https://developers.google.com/search/docs/specialty/international/localized-versions) only for actual equivalents. Reconcile every source route independently.
- Require [server verification](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/) before sending messages. Confirm supported integrations and permission separately.

## Verification limits

Static tests detect conflicting instructions and broken examples. A generated deployment still requires separate browser, accessibility, form and release checks.

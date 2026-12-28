## Selection and scope

- Use explicit priority 3 to preserve the existing default. Read membership from the pack manifests. Keep unscoped headers free of paths per [Claude rules](https://code.claude.com/docs/en/memory).
- The router sets website intent on every website pack trigger. Keep the existing Maps list and require site context for new registry phrases.
- The test uses a fresh in-memory SQL index, positive and negative cases and real catalog discovery. It isolates trigger matching from semantic ranking and automatic pack expansion.
- One owner handled this cross-rule review because routing, native scope and the corrections interact. No live site or provider availability is inferred.

## Reviewed rule sections

### rules/cinematic-hud-standard.md

- Lines 1–20. Check product targets separately from field thresholds and account for reduced motion. [Web Vitals](https://web.dev/articles/vitals) · [Reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion)
- Lines 21–25. Undo needs a genuinely reversible action. [Error prevention](https://www.w3.org/WAI/WCAG22/Understanding/error-prevention-legal-financial-data.html)

### rules/dogfood-theme-tools-main-and-logo-registry.md

- Lines 1–9. Explicit site phrases avoid introducing build intent on a registry lookup. Keep artifact qualification independent. [npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci)
- Lines 10–32. Domain-specific branding remains a local record. Verify app icon masks separately from transparent navbar marks. [Icon masks](https://www.w3.org/TR/appmanifest/#icon-masks) · [Functional images](https://www.w3.org/WAI/tutorials/images/functional/)

### rules/embarrassingly-easy-to-use.md

- Lines 1–20. Usability is a product objective. Keep essential guidance and review opportunities in short flows. [Form instructions](https://www.w3.org/WAI/tutorials/forms/instructions/) · [Error prevention](https://www.w3.org/WAI/WCAG22/Understanding/error-prevention-legal-financial-data.html)
- Lines 21–51. Avoid sacrificing instructions or error prevention to meet the click budget. Mirrored placement is local policy. [Form instructions](https://www.w3.org/WAI/tutorials/forms/instructions/) · [Error prevention](https://www.w3.org/WAI/WCAG22/Understanding/error-prevention-legal-financial-data.html)

### rules/google-maps-panels.md

- Lines 1–22. Keep the existing Maps trigger list. Limit embedding to approved public locations. [Maps sharing](https://support.google.com/maps/answer/144361?hl=en) · [Maps embeds](https://developers.google.com/maps/documentation/embed/embedding-map)
- Lines 23–29. Distinguish a copied embed from the keyed API and the keyless search URL. [Maps sharing](https://support.google.com/maps/answer/144361?hl=en) · [Maps API requirements](https://developers.google.com/maps/documentation/embed/usage-and-billing) · [Maps URLs](https://developers.google.com/maps/documentation/urls/get-started)
- Lines 30–37. Keep fallback links and readable addresses independent of the iframe. [Maps URLs](https://developers.google.com/maps/documentation/urls/get-started)
- Lines 23–29. Apply the policy on the actual response. [Cloudflare headers](https://developers.cloudflare.com/workers/static-assets/headers/)

### rules/inline-editing.md

- Lines 1–19. Visible keyboard focus can coexist with a stable input box. [Focus visibility](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) · [CSS outlines](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/outline)
- Lines 20–26. Use an outline without changing layout. Reserve the control footprint. [CSS outlines](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/outline)
- Lines 27–38. Distinguish reversible edits and irreversible submissions. Retain errors and drafts. [Error prevention](https://www.w3.org/WAI/WCAG22/Understanding/error-prevention-legal-financial-data.html) · [Status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html)

### rules/interconnectedness.md

- Lines 1–34. Check real entry points before classifying unreachable code. [Knip](https://knip.dev/guides/handling-issues)
- Lines 35–43. Interpret module graph findings in project context. [Knip](https://knip.dev/guides/handling-issues)
- Lines 44–59. Confirm inbound links on intended public pages. [Crawlable links](https://developers.google.com/search/docs/crawling-indexing/links-crawlable)

### rules/logo-contrast.md

- Lines 1–22. Separate the house target from the logotype exception. [Contrast minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
- Lines 23–40. Name the home link with meaningful alternative text. Put backing on the navigation surface. [Functional images](https://www.w3.org/WAI/tutorials/images/functional/)
- Lines 41–77. Keep the full name available even when truncated. Historical sizing results are local observations. [Functional images](https://www.w3.org/WAI/tutorials/images/functional/) · [Contrast minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

### rules/logo-generation.md

- Lines 1–28. Separate transparent favicons from maskable assets with an opaque safe area. [Icon masks](https://www.w3.org/TR/appmanifest/#icon-masks)
- Lines 29–60. Check current model access before generation and use bindings where available. [Workers AI](https://developers.cloudflare.com/workers-ai/models/flux-1-schnell/) · [Icon masks](https://www.w3.org/TR/appmanifest/#icon-masks)
- Lines 61–97. Keep essential detail legible at small sizes. Candidate quality remains a local judgement. [Icon masks](https://www.w3.org/TR/appmanifest/#icon-masks)
- Lines 98–126. Historical provider incidents do not establish present availability. [Workers AI](https://developers.cloudflare.com/workers-ai/models/flux-1-schnell/)

### rules/nebula-waiting-experience.md

- Lines 1–33. Announce real operation phases with text independent of motion. [Status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html)
- Lines 34–54. Respect reduced motion and suspend hidden rendering. [Reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion) · [Page visibility](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API)
- Lines 55–69. Keep assistive technology informed even when visual effects are disabled. [Status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html) · [Reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion)

### rules/public-front-door.md

- Lines 1–17. Keep public marketing and private app boundaries explicit. [Access paths](https://developers.cloudflare.com/cloudflare-one/access-controls/policies/app-paths/)
- Lines 18–28. Preserve the local exception. Verify actual path precedence separately from intro state. [Access paths](https://developers.cloudflare.com/cloudflare-one/access-controls/policies/app-paths/)

### rules/real-time-data-no-manual-refresh.md

- Lines 1–22. Use visibility changes to avoid hidden polling. [Page visibility](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API)
- Lines 23–36. Preserve the existing freshness triggers and foreground refresh behavior. [Page visibility](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API)

### rules/style-guide-driven-decisions.md

- Lines 1–24. Use published stack conventions for decision records. [Rules of React](https://react.dev/reference/rules)
- Lines 25–39. Replace outdated framework guidance with React and preserve package boundaries. [Rules of React](https://react.dev/reference/rules) · [Node packages](https://nodejs.org/api/packages.html)
- Lines 40–53. Use the most applicable official guide and document deviations. [Rules of React](https://react.dev/reference/rules)

### rules/supremacy-wars.md

- Lines 1–27. A repeated request alone cannot establish an exit code. Keep suggested reminders separate from verified output. [Claude hooks](https://code.claude.com/docs/en/hooks)
- Lines 28–42. Record the hook event and observed result when available. [Claude hooks](https://code.claude.com/docs/en/hooks)

### rules/theme-tools-skill-integration.md

- Lines 1–23. Keep consumers on public exports and check installed versions. [Node packages](https://nodejs.org/api/packages.html)
- Lines 24–33. Reproduce installation with a consistent lockfile and isolated dependencies. [npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci) · [Node packages](https://nodejs.org/api/packages.html)
- Lines 34–40. Check keyboard focus and reduced motion on rendered controls. [Focus visibility](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) · [Reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion)
- Lines 41–63. Treat delivery evidence and package installation as distinct checks. [npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci)
- Lines 41–63. Limit telemetry to required data. [OpenTelemetry guidance](https://opentelemetry.io/docs/security/handling-sensitive-data/)

## Integrated routing evidence

- An isolated offline run on this checkout classified “Fix inline editing” as ordinary work and “Review the master site template” and “contact page map” as website builds.
- “Read the logo registry” also activated the website pack via the pre-existing brand asset pipeline. “Inspect theme.tools exports” did so through other shared design members.
- Follow-up for the router owner, high priority. Separate a website request from incidental pack membership. Verify those lookups keep focused matches without activating the full build, and preserve actual site builds under both token budgets.

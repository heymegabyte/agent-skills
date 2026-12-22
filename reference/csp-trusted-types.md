# CSP Level 3 and Trusted Types — implementation reference

Use [the browser policy rule](../rules/csp-trusted-types.md). This minimal Worker response illustrates a fixed trusted bootstrap. Apply the same contract to the shared application renderer.

## Response fixture

```js
function renderFixture() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  const nonce = btoa(String.fromCharCode(...bytes))
  const policy = [
    "default-src 'none'",
    "base-uri 'none'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    `script-src 'nonce-${nonce}' 'strict-dynamic'`,
    "require-trusted-types-for 'script'",
    "trusted-types 'none'",
  ].join('; ')
  return new Response(
    `<!doctype html><title>Fixture</title><p id="status">Waiting</p><script nonce="${nonce}">document.getElementById("status").textContent = "Ready"</script>`,
    { headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'private, no-store',
      'Content-Security-Policy': policy,
    } },
  )
}
```

- Generate the nonce inside the request. Verify its header and element agree, repeated responses differ and the delivered document is never shared by a cache.
- The fixture loads no external resources. Derive production image, style, font, frame, connection and form directives from actual dependencies.

## Hono and edge integration

- Establish the request nonce before rendering. Use one owner for the final CSP and confirm error pages receive appropriate headers.
- Check redirects, cache behavior and header transforms on the serving revision. Verify required third-party integrations before deployment.

- Prefer setting the nonce at a trusted template call site. Never iterate over arbitrary script tags granting them all trust.
- If using HTMLRewriter, transform only controlled template content before inserting externally supplied data. A selector alone cannot prove trusted provenance.

## Trusted Types

- Prefer `textContent` and DOM creation. If no policy is needed, keep `trusted-types 'none'` as in the fixture.
- For required rich HTML, allow only audited policy names. Create the policy once with a maintained sanitizer configured for the actual context.
- Preserve sanitization even where the browser lacks Trusted Types. Never return raw untrusted input from a fallback or enable a permissive default policy.
- Verify framework requirements and tested policy names before allowing additional policies. Do not recreate library policies from assumptions.

## Reporting and browser verification

- Bind a named group in `Reporting-Endpoints` to an approved absolute HTTPS URL. Match `report-to` to that group in the policy.
- Verify the collector accepts supported report shapes under strict size, rate and schema limits. Return 204 for accepted reports.

- Retain aggregate directive, disposition and release data. Discard URL queries, fragments, raw samples, bodies and identity information.
- In a controlled browser fixture, verify the approved bootstrap changes the status and a harmless unapproved script remains blocked.
- Verify the deployed header and behavior independently. Missing reports alone cannot prove enforcement.

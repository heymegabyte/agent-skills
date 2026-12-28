/**
 * Normalize a trusted Auth0 tenant or custom DNS hostname before building URLs.
 * Callers must select the tenant from deployment configuration, never request data.
 * @module auth0-domain
 * @example
 *   auth0Domain("Login.Example.org") // "login.example.org"
 */
export function auth0Domain(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 253) return;
  const labels = value.split(".");
  if (labels.length < 2 || labels.some(label =>
    !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))) return;
  const host = value.toLowerCase();
  const url = URL.parse("https://" + host);
  // Exclude numeric IP literals and alternate forms canonicalized by the URL parser.
  if (!url || url.hostname !== host || /^[0-9.]+$/.test(host)) return;
  return host;
}

// Historical compatibility fixtures for the manual drift report. Never send on script requests.
export const REAL_UA_DESKTOP =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36';

export const REAL_UA_IOS =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1';

const identity = 'AgentSkillsSiteReader/1.0';
export default identity;

export const REAL_HEADERS = Object.freeze({
  'User-Agent': identity,
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
});

// Keep the caller's original deadline across all hops. Only public GETs are supported.
export async function fetchSiteAsset(url, { signal, headers }) {
  let current = new URL(url);
  const origin = current.origin;
  const visited = new Set();
  for (;;) {
    current.hash = '';
    if (!['http:', 'https:'].includes(current.protocol) || current.origin !== origin ||
        current.username || current.password) {
      throw new Error('Site download requires the approved HTTP(S) origin without credentials');
    }
    if (visited.has(current.href) || visited.size >= 6) throw new Error('Site redirect limit reached');
    visited.add(current.href);
    const response = await fetch(current.href, {
      headers: { 'User-Agent': identity, Accept: headers.Accept },
      redirect: 'manual',
      signal,
    });
    if (![301, 302, 303, 307, 308].includes(response.status)) return response;
    const location = response.headers.get('location');
    await response.body?.cancel();
    if (!location) throw new Error('Site redirect missing destination');
    current = new URL(location, current);
  }
}

# Confirm desired agent fabric

## Decision

Cloudflare documents route lists under data.routes and individual resources under result. Treat malformed or incomplete inventory as a failed preflight. Complete discovery for all targets before executing any planned operation. Compare exact graph contents from the deployed version.

Recheck candidate elements before deployment and read the active version again afterward. If a request succeeds remotely but readback fails, the operator must inspect the target before retrying. Earlier confirmed changes remain in the summary. Portal DNS, upstream connectivity, search metadata migration and production inference are outside the identity checks.

## Section research

### bin/reconcile-cloudflare-agent-fabric.mjs

- Lines 1–14. Use local command state and separate changed, skipped and matched records. [Node.js](https://nodejs.org/api/process.html).
- Lines 15–22. Check target names and reject duplicates before applying changes. [Node.js](https://nodejs.org/api/util.html).
- Lines 23–33. Bound fetch duration and require explicit success without returning raw responses. [Node.js](https://nodejs.org/api/globals.html).
- Lines 34–45. Handle native route envelopes alongside result arrays and page numbers. [Cloudflare](https://developers.cloudflare.com/api/ai-gateway/dynamic-routing/methods/list/).
- Lines 46–56. Validate inventory size and consistency across pages. [Cloudflare](https://developers.cloudflare.com/api/ai-search/methods/list/).
- Lines 57–73. Reject duplicate IDs or truncated results before treating resources as absent. [Cloudflare](https://developers.cloudflare.com/api/mcp/portals/methods/list/).
- Lines 74–83. Require explicit provider and model settings. [Cloudflare](https://developers.cloudflare.com/ai-gateway/features/routing/dynamic-routing/json-configuration/).
- Lines 84–95. Keep a configured fallback mandatory and construct stable graph identifiers. [Cloudflare](https://developers.cloudflare.com/ai-gateway/features/routing/dynamic-routing/json-configuration/).
- Lines 96–109. Retain model timeout, retries and branched outputs. [Cloudflare](https://developers.cloudflare.com/ai-gateway/features/routing/dynamic-routing/json-configuration/).
- Lines 110–126. Terminate the fallback with no extra retries. [Cloudflare](https://developers.cloudflare.com/ai-gateway/features/routing/dynamic-routing/json-configuration/).
- Lines 127–136. Read the active deployment from its route and load the corresponding version. [Cloudflare](https://developers.cloudflare.com/api/ai-gateway/dynamic-routing/versions/methods/get/).
- Lines 137–151. Resolve unique route names and validate numeric settings before planning. [Cloudflare](https://developers.cloudflare.com/api/ai-gateway/dynamic-routing/methods/list/).
- Lines 152–160. Check the returned name and read back a newly created route. [Cloudflare](https://developers.cloudflare.com/api/ai-gateway/dynamic-routing/methods/create/).
- Lines 161–166. Use deep equality to leave matching active graphs unchanged. [Node.js](https://nodejs.org/api/util.html).
- Lines 167–174. Resolve the candidate version ID without substituting the route ID. [Cloudflare](https://developers.cloudflare.com/api/ai-gateway/dynamic-routing/versions/methods/create/).
- Lines 175–183. Check the graph before promotion and verify active deployment afterward. [Cloudflare](https://developers.cloudflare.com/api/ai-gateway/dynamic-routing/deployments/methods/create/).
- Lines 184–194. Resolve the namespace and distinguish present search identities. [Cloudflare](https://developers.cloudflare.com/api/ai-search/methods/list/).
- Lines 195–203. Validate the returned instance ID before confirming creation. [Cloudflare](https://developers.cloudflare.com/api/ai-search/methods/create/).
- Lines 204–216. Require consistent portal ID and hostname before declaring a match. [Cloudflare](https://developers.cloudflare.com/api/mcp/portals/methods/list/).
- Lines 217–229. Validate portal creation separately from DNS and upstream availability. [Cloudflare](https://developers.cloudflare.com/api/mcp/portals/methods/create/).
- Lines 230–241. Parse only supported options and reject empty manifests. [Node.js](https://nodejs.org/api/util.html).
- Lines 242–250. Finish discovery before applying operations or reporting proposed changes. [Node.js](https://nodejs.org/api/test.html).
- Lines 251–257. Fail incomplete operations while retaining prior confirmed actions. [Node.js](https://nodejs.org/api/process.html).
- Lines 258–264. Describe the limits of portal verification in the final report. [Cloudflare](https://developers.cloudflare.com/cloudflare-one/access-controls/ai-controls/mcp-portals/).

### config/cloudflare-agent-fabric.json

- Lines 1–7. Keep the first gateway and its five intent names as explicit local policy. [Cloudflare](https://developers.cloudflare.com/api/ai-gateway/dynamic-routing/methods/list/).
- Lines 8–12. Resolve the same intents independently for the second gateway. [Cloudflare](https://developers.cloudflare.com/api/ai-gateway/dynamic-routing/methods/list/).
- Lines 13–22. Use the fast route timeout with a fallback model and one retry. [Cloudflare](https://developers.cloudflare.com/ai-gateway/features/routing/dynamic-routing/json-configuration/).
- Lines 23–34. Preserve the standard route model pair and two retries. [Cloudflare](https://developers.cloudflare.com/ai-gateway/features/routing/dynamic-routing/json-configuration/).
- Lines 35–46. Keep the premium pair separate from fast inference. [Cloudflare](https://developers.cloudflare.com/ai-gateway/features/routing/dynamic-routing/json-configuration/).
- Lines 47–55. Preserve separate vision provider and fallback references. [Cloudflare](https://developers.cloudflare.com/ai-gateway/features/routing/dynamic-routing/json-configuration/).
- Lines 56–65. Keep the bulk timeout and retries independent from interactive routes. [Cloudflare](https://developers.cloudflare.com/ai-gateway/features/routing/dynamic-routing/json-configuration/).
- Lines 66–77. Identify the eight requested instances inside the default namespace. [Cloudflare](https://developers.cloudflare.com/ai-search/api/instances/rest-api/).
- Lines 78–85. Send five named text fields on initial instance creation. [Cloudflare](https://developers.cloudflare.com/api/ai-search/methods/create/).
- Lines 86–93. Keep the portal hostname external and preserve code mode and gateway preferences. [Cloudflare](https://developers.cloudflare.com/api/mcp/portals/methods/create/).

### tests/fabric-reconciliation.test.mjs

- Lines 1–15. Load the real manifest relative to the test module and restrict individual scenarios to one route. [Node.js](https://nodejs.org/api/esm.html).
- Lines 16–26. Build each fixture in its own disposable directory. [Node.js](https://nodejs.org/api/fs.html).
- Lines 27–34. Intercept fetch, record requests and exercise errors without provider traffic. [Node.js](https://nodejs.org/api/globals.html).
- Lines 35–41. Model later search pages, mismatched creation results and portal conflict. [Cloudflare](https://developers.cloudflare.com/api/ai-search/methods/list/).
- Lines 42–46. Reproduce the native route list shape and creation response. [Cloudflare](https://developers.cloudflare.com/api/ai-gateway/dynamic-routing/methods/list/).
- Lines 47–54. Model version creation and the case where active deployment remains stale. [Cloudflare](https://developers.cloudflare.com/api/ai-gateway/dynamic-routing/deployments/methods/create/).
- Lines 55–69. Inject only synthetic model references and use the generated graph for an exact repeat. [Cloudflare](https://developers.cloudflare.com/ai-gateway/features/routing/dynamic-routing/json-configuration/).
- Lines 70–78. Bound the subprocess and inspect its status, output and request journal. [Node.js](https://nodejs.org/api/child_process.html).
- Lines 79–89. Verify preview and creation with the same provider response shape. [Cloudflare](https://developers.cloudflare.com/api/ai-gateway/dynamic-routing/methods/create/).
- Lines 90–96. Assert no writes for a graph already deployed. [Cloudflare](https://developers.cloudflare.com/api/ai-gateway/dynamic-routing/versions/methods/get/).
- Lines 97–106. Confirm a new deployment and reject a stale active version. [Cloudflare](https://developers.cloudflare.com/api/ai-gateway/dynamic-routing/deployments/methods/create/).
- Lines 107–114. Reject incomplete dependencies and inconsistent provider records before writes. [Cloudflare](https://developers.cloudflare.com/api/mcp/portals/methods/list/).
- Lines 115–123. Exercise multi-page identity checks and reject incomplete creation evidence. [Cloudflare](https://developers.cloudflare.com/api/ai-search/methods/create/).
- Lines 124–130. Reject unknown switches and duplicate targets before requests. [Node.js](https://nodejs.org/api/util.html).
- Lines 131–138. Exercise the complete checked-in manifest without performing any write. [Node.js](https://nodejs.org/api/test.html).

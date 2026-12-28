# Local retrieval evidence and model admission

## Evidence and boundaries

- The old literal selector could choose the second copy of a path while the verifier read the first. A tracked diff also omits untracked paths. Reject ambiguous paths and compare the working bytes with a regular blob at the receipt revision.
- A loopback server returned a complete test document and then a fabricated evidence field. Only the complete document produced a local digest. Its displayed excerpt was 80 characters.
- Keep the existing literal surface, model names, dimensions and VRAM floors. Disallow silent embedding truncation. A classifier must return a completed assistant reply with the requested model and stop reason.
- A simulated SSH executable exercised successful classification and an unavailable host. The latter produced one journal entry and exit 75. A failed publication cannot certify a fallback.
- Checks cover 12 RTX, 17 XERJ and six fallback tests. No live GPU capacity, model quality, deployed XERJ version or external service was measured.
- An approved receipt remains a trusted local input. Source verification establishes byte agreement at check time. Recheck before acting if the checkout or receipt changes.

## Section review

### bin/rtx-helper.py

- Lines 1–25. Keep GPU admission thresholds separate from reported free memory. [docs.nvidia.com](https://docs.nvidia.com/deploy/nvidia-smi/index.html).
- Lines 26–38. Reject duplicate keys, unpaired surrogates and nonfinite numbers. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 39–66. Bound tasks and use separate retrieval query and document prefixes. [huggingface.co](https://huggingface.co/nomic-ai/nomic-embed-text-v1.5).
- Lines 67–75. Acquire the per-user nonblocking helper lock before admission. [man7.org](https://man7.org/linux/man-pages/man1/flock.1.html).
- Lines 76–82. Keep the request on loopback with curl defaults disabled. [curl.se](https://curl.se/docs/manpage.html).
- Lines 83–94. Pass input over SSH stdin and check response length before decoding. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 95–114. Validate model and embedding shape and disable context truncation. [docs.ollama.com](https://docs.ollama.com/api/embed).
- Lines 115–129. Normalize finite directions and resolve score ties by input order. [docs.python.org](https://docs.python.org/3/library/math.html).
- Lines 130–155. Constrain labels with an explicit JSON schema. [docs.ollama.com](https://docs.ollama.com/capabilities/structured-outputs).
- Lines 156–172. Require the expected model, assistant role and completed generation. [docs.ollama.com](https://docs.ollama.com/api/chat).
- Lines 173–185. Route frontier requests before reading private input. [docs.python.org](https://docs.python.org/3/library/argparse.html).
- Lines 186–193. Bound the input stream and suppress raw parse diagnostics. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 194–230. Accept only the expected route or a matching fallback banner and tier. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 231–252. Convert invalid numeric and transport outcomes into explicit failures. [docs.python.org](https://docs.python.org/3/library/math.html).
- Lines 253–277. Bound fallback publication and preserve publisher failure status. [docs.python.org](https://docs.python.org/3/library/subprocess.html).

### bin/rtx-task-route.py

- Lines 1–18. Disable curl configuration while probing the loopback model catalog. [curl.se](https://curl.se/docs/manpage.html).
- Lines 19–38. Use noninteractive SSH without reading the parent input stream. [man.openbsd.org](https://man.openbsd.org/ssh).
- Lines 39–63. Check model identifiers and reject invalid or oversized catalog replies. [docs.ollama.com](https://docs.ollama.com/api/openai-compatibility).
- Lines 64–74. Constrain host and fallback tier at the command boundary. [docs.python.org](https://docs.python.org/3/library/argparse.html).
- Lines 75–94. Propagate publication errors and limit blocking time. [docs.python.org](https://docs.python.org/3/library/subprocess.html).

### bin/xerj-query.py

- Lines 1–29. Require unambiguous JSON representation. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 30–43. Reject nonnumeric and nonfinite vector entries and invalid text. [docs.python.org](https://docs.python.org/3/library/math.html).
- Lines 44–56. Restrict scope and literal syntax. [docs.python.org](https://docs.python.org/3/library/re.html).
- Lines 57–67. Bind revision to facts operations and separate lookup from ask. [raw.githubusercontent.com](https://raw.githubusercontent.com/xerj-org/xerj/main/docs/FACTS_API.md).
- Lines 68–97. Build lexical, vector and hybrid search requests with bounded sizes. [xerj.org](https://xerj.org/docs/queries).
- Lines 98–109. Limit loopback response bytes before decoding. [docs.python.org](https://docs.python.org/3/library/http.client.html).
- Lines 110–120. Check the operation response type and reserve local evidence fields. [github.com](https://github.com/xerj-org/xerj/blob/main/docs/FACTS_API.md).
- Lines 121–145. Reject incomplete or malformed results and close every connection. [docs.python.org](https://docs.python.org/3/library/http.client.html).
- Lines 146–162. Validate the vector contract before requesting local embeddings. [docs.ollama.com](https://docs.ollama.com/api/embed).
- Lines 163–199. Bound the helper invocation and validate reported model, vector and dimensions. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 200–226. Match every literal in a single unambiguous source. [docs.python.org](https://docs.python.org/3/library/re.html).
- Lines 227–246. Anchor excerpts and preserve original source offsets. [docs.python.org](https://docs.python.org/3/library/re.html).
- Lines 247–252. Remove inherited Git overrides before inspecting the requested workspace. [git-scm.com](https://git-scm.com/docs/git).
- Lines 253–280. Check receipt scope, revision, port type and workspace. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 281–308. Check tracked changes at the selected pathspecs. [git-scm.com](https://git-scm.com/docs/git-diff).
- Lines 309–330. Reject path escapes and ambiguous same-path hits. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 331–344. Open each component relative to its directory without following links. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 345–361. Require one regular tree entry with matching name and byte count. [git-scm.com](https://git-scm.com/docs/git-ls-tree).
- Lines 362–374. Compare committed bytes with the full indexed and working document. [git-scm.com](https://git-scm.com/docs/git-cat-file).
- Lines 375–391. Stop if fallback publication fails or times out. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 392–419. Require an explicit scope or receipt and bound the displayed snippet. [docs.python.org](https://docs.python.org/3/library/argparse.html).
- Lines 420–439. Validate the source check options and request before retrieval. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 440–462. Keep managed query vectors distinct from caller-supplied vectors. [huggingface.co](https://huggingface.co/nomic-ai/nomic-embed-text-v1.5).
- Lines 463–480. Check receipt freshness and attach local proof before shortening content. [docs.python.org](https://docs.python.org/3/library/hashlib.html).
- Lines 481–490. Emit successful results or return the published fallback status. [docs.python.org](https://docs.python.org/3/library/json.html).

### control-plane/tests/test_rtx_helper.py

- Lines 1–35. Ensure frontier work cannot dispatch a helper. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 36–46. Check stable scoring and bounded task input. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 47–60. Verify admission order and private input transport. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 61–90. Exercise invalid labels inside valid envelopes and reject partial or conflicting responses. [docs.ollama.com](https://docs.ollama.com/capabilities/structured-outputs).
- Lines 91–105. Check explicit truncation control and unusable directions. [docs.ollama.com](https://docs.ollama.com/api/embed).
- Lines 106–123. Isolate a synthetic SSH command in a private directory. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 124–152. Match CLI fallback output to its journal entry. [docs.python.org](https://docs.python.org/3/library/subprocess.html).

### control-plane/tests/test_rtx_task_route.py

- Lines 1–24. Require exact model selection and inspect probe arguments. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 25–43. Simulate timeout, device and transport failures. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 44–53. Reject duplicate, oversized and excessively nested catalog data. [docs.python.org](https://docs.python.org/3/library/json.html).

### control-plane/tests/test_xerj_query.py

- Lines 1–29. Test exact namespace selection and separate endpoint paths. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 30–45. Bind exact fact lookups to their revision. [raw.githubusercontent.com](https://raw.githubusercontent.com/xerj-org/xerj/main/docs/FACTS_API.md).
- Lines 46–64. Exercise literal weighting in hybrid queries. [xerj.org](https://xerj.org/docs/queries).
- Lines 65–81. Verify helper input and model mismatch handling. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 82–94. Require all literals together without prefix matches. [docs.python.org](https://docs.python.org/3/library/re.html).
- Lines 95–106. Assert bounded snippets preserve source coordinates. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 107–144. Check stale revision and dirty scope rejection. [git-scm.com](https://git-scm.com/docs/git-diff).
- Lines 145–164. Create a disposable committed document with isolated Git settings. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 165–185. Reject duplicates, untracked files, changed blobs and symlink redirects. [git-scm.com](https://git-scm.com/docs/git-ls-tree).
- Lines 186–195. Verify bounded hybrid legs. [xerj.org](https://xerj.org/docs/queries).
- Lines 196–211. Exercise malformed, partial and forged search envelopes. [docs.python.org](https://docs.python.org/3/library/http.client.html).
- Lines 212–223. Check padded text and invalid numeric helper results. [docs.python.org](https://docs.python.org/3/library/math.html).
- Lines 224–242. Serve synthetic search results only over loopback. [docs.python.org](https://docs.python.org/3/library/http.server.html).
- Lines 243–276. Inject an invalid inherited Git directory into a disposable checkout query. [git-scm.com](https://git-scm.com/docs/git).
- Lines 277–315. Inspect digest, excerpt and fallback before stopping the fixture thread. [docs.python.org](https://docs.python.org/3/library/threading.html).

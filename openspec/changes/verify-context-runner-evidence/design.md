# Context runner verification

## Decision

- Keep the [workflow](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax) invocation and receipt keys stable. Degraded output names the stage and exception type without including response bodies.
- Require the actual pinned graph result shape and Context Mode stats header. The staged server advertises a development build label. Reported package versions remain installation pins.
- Treat the saved RTK record as a comparison input. Resolve the current executable from PATH and compare its verified release and the current policy against the supplied record.
- Freshness here means rechecking current bytes and policy. An older record for unchanged inputs is valid. The probe does not prove a hosted runner or other account is ready.
- Inspect staged tools using isolated account and graph directories. The probe exercises the selected installations. It does not revalidate the two context archives.
- Keep error diagnostics local. Roll back the probe and tests together if the staged protocol changes, then refresh the expected contract from a clean fixture.

## Verification

- Original failures included successful false positives, a missing receipt on null JSON and a mismatched identifier that exceeded the fixture timeout.
- Twelve disposable runner cases and eight RTK doctor tests passed. The installed Codebase Memory 0.12.1 and Context Mode 2.2.4 passed with and without RTK.
- RTK 1.2.1 reduced 16,016 bytes to 692 and recovered the exact bytes. Changing only the policy digest produced a degraded receipt at the provenance stage.

### control-plane/context-runner-readiness.py

- Lines 1–21. Keep execution local to the staged tool subprocesses. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 22–25. Pin the requested protocol and local exchange limit. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-03-26/basic/lifecycle).
- Lines 26–43. Reject duplicate keys, nonstandard constants and nonobject responses. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 44–50. Load the adjacent doctor and select its platform release. [docs.python.org](https://docs.python.org/3/library/runpy.html).
- Lines 51–61. Compare fresh executable evidence and current policy digest. [docs.python.org](https://docs.python.org/3/library/hashlib.html).
- Lines 62–68. Reject error flags before accepting structured content. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-03-26/server/tools).
- Lines 69–94. Require the named function row in the disposable TypeScript file. [github.com](https://github.com/DeusData/codebase-memory-mcp).
- Lines 95–110. Correlate integer identifiers and separate notifications from results. [www.jsonrpc.org](https://www.jsonrpc.org/specification).
- Lines 111–125. Require the negotiated protocol, server identity and tools capability. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-03-26/basic/lifecycle).
- Lines 126–145. Match the staged stats header and exclude diagnostic messages. [docs.python.org](https://docs.python.org/3/library/re.html).
- Lines 146–157. Prepare a fixed search with an interior Unicode marker. [docs.python.org](https://docs.python.org/3/library/shlex.html).
- Lines 158–189. Check reduction, omission of the marker and byte-exact recovery. [github.com](https://github.com/rtk-ai/rtk).
- Lines 190–196. Select context pins for the local platform. [docs.python.org](https://docs.python.org/3/library/platform.html).
- Lines 197–202. Find Node and require installed entry points. [docs.python.org](https://docs.python.org/3/library/shutil.html).
- Lines 203–221. Isolate home, checkout, cache and graph runtime paths. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 222–232. Run checked commands with deadlines and decode graph results. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 233–235. Initialize a temporary checkout with a known symbol. [git-scm.com](https://git-scm.com/docs/git-init).
- Lines 236–239. Commit with disposable identity. [git-scm.com](https://git-scm.com/docs/git-commit).
- Lines 240–251. Check the indexed project and named function. [github.com](https://github.com/DeusData/codebase-memory-mcp).
- Lines 252–264. Order initialization, notification and tool request. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-03-26/basic/lifecycle).
- Lines 265–277. Set a shared monotonic exchange deadline. [docs.python.org](https://docs.python.org/3/library/time.html).
- Lines 278–285. Write newline-delimited UTF-8 JSON messages. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-03-26/basic/transports).
- Lines 286–296. Reject additional complete responses before issuing another call. [www.jsonrpc.org](https://www.jsonrpc.org/specification).
- Lines 297–308. Bound response reads and handle early end of stream. [docs.python.org](https://docs.python.org/3/library/select.html).
- Lines 309–312. Call stats only after successful negotiation. [github.com](https://github.com/mksglu/context-mode).
- Lines 313–321. Terminate and reap the child and close both pipes. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 322–332. Include recovery evidence only when requested. [github.com](https://github.com/rtk-ai/rtk).
- Lines 333–336. Keep the optional readiness input. [docs.python.org](https://docs.python.org/3/library/argparse.html).
- Lines 337–345. Signal failure with a safe structured receipt and nonzero status. [docs.python.org](https://docs.python.org/3/library/sys.html).

### control-plane/tests/test_context_runner_readiness.py

- Lines 1–15. Load pins from the checkout under test. [docs.python.org](https://docs.python.org/3/library/runpy.html).
- Lines 16–26. Construct temporary release paths and register cleanup. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 27–40. Represent successful graph and tool results. [github.com](https://github.com/DeusData/codebase-memory-mcp).
- Lines 41–47. Install a disposable graph executable. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 48–63. Drive the fake server through line-oriented stdio. [nodejs.org](https://nodejs.org/api/readline.html).
- Lines 64–71. Invoke the real entry point in an isolated environment. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 72–78. Assert nonzero status and safe diagnostics. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 79–83. Check the valid control. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 84–93. Reject contradictory index state and misplaced marker text. [github.com](https://github.com/DeusData/codebase-memory-mcp).
- Lines 94–98. Reject boolean IDs and invalid envelopes. [www.jsonrpc.org](https://www.jsonrpc.org/specification).
- Lines 99–102. Require tools capability negotiation. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-03-26/basic/lifecycle).
- Lines 103–109. Reject arbitrary text and malformed content. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-03-26/server/tools).
- Lines 110–125. Reject unverified executable claims. [github.com](https://github.com/rtk-ai/rtk).
- Lines 126–129. Distinguish a stats diagnostic from measurements. [github.com](https://github.com/mksglu/context-mode).
- Lines 130–139. Check notification handling and duplicate keys. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 140–151. Reject a buffered response sent before the request. [www.jsonrpc.org](https://www.jsonrpc.org/specification).
- Lines 152–153. Exercise the local frame size limit. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-03-26/basic/transports).

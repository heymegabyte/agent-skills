# Report transport prerequisites accurately

ACTIVE means a local executable exists or a TCP connection succeeded. It says nothing about authentication, package availability or protocol initialization. Keep existing HTTP checks scoped to explicitly configured HTTP transports. Preserve the JSON array and use the same exit rule for both renderers.

## Section research

### bin/mcp-healthcheck.mjs

- Lines 1–8. Transport prerequisites precede initialization and capability negotiation. [MCP lifecycle](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle).
- Lines 9–12. Keep explicit paths intact and split PATH at the platform delimiter. [Node path](https://nodejs.org/api/path.html).
- Lines 13–23. Require regular files with execute access. POSIX permissions describe this instant only. [Node file system](https://nodejs.org/api/fs.html).
- Lines 24–28. Parse before attempting a connection and classify malformed HTTP targets locally. [Node URL](https://nodejs.org/api/url.html).
- Lines 29–32. Retain bracketed IPv6 in the display address and pass a bare host to the socket. [Node networking](https://nodejs.org/api/net.html).
- Lines 33–44. Release sockets on success and explicitly close them on timeout. [Node socket timeout](https://nodejs.org/api/net.html#socketsettimeouttimeout-callback).
- Lines 45–51. Distinguish TCP success from an application response. [MCP transports](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).
- Lines 52–68. Route explicit HTTP entries and check local command and argument types before inspection. [Claude Code MCP](https://code.claude.com/docs/en/mcp).
- Lines 69–81. Limit every local result to executable presence because invoking npx can install missing packages. [npm](https://docs.npmjs.com/cli/v11/commands/npx/).
- Lines 82–93. Require a configuration object and accept a missing user server map as empty. [Claude Code MCP scopes](https://code.claude.com/docs/en/mcp).
- Lines 94–100. Preserve the human-readable header and use one counter per status. [Node console](https://nodejs.org/api/console.html).
- Lines 101–115. Print each row once and derive the totals from its status. [Node console output](https://nodejs.org/api/console.html).
- Lines 116–122. Report invalid input on stderr and set a failing process status. [Node process](https://nodejs.org/api/process.html).
- Lines 123–125. Sort before joining checks so completion timing cannot reorder the report. [Promise.all](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all).
- Lines 126–129. Set the same exit code for both renderers and allow pending writes to finish. [Node exit behavior](https://nodejs.org/api/process.html#processexitcode).

### tests/mcp-health-results.test.mjs

- Lines 1–10. Resolve the CLI relative to the test module, including paths with spaces. [Node file URLs](https://nodejs.org/api/url.html).
- Lines 11–14. Remove each temporary home on test completion. [Node test context](https://nodejs.org/api/test.html).
- Lines 15–29. Preload a socket double with deterministic connect, error and timeout events. [Node networking](https://nodejs.org/api/net.html).
- Lines 30–48. Bound child execution and isolate the home and executable path. [Node child processes](https://nodejs.org/api/child_process.html).
- Lines 49–57. Detect any accidental invocation of the fake package launcher. [npm execution](https://docs.npmjs.com/cli/v11/commands/npx/).
- Lines 58–74. Compare missing bash, a directory, a plain file and the running Node executable. [Node file checks](https://nodejs.org/api/fs.html).
- Lines 75–94. Assert stable result ordering and consistent failure codes across formats. [Node assertions](https://nodejs.org/api/assert.html).
- Lines 95–108. Verify IPv6 formatting, timeout and refused connection without network traffic. [Node networking](https://nodejs.org/api/net.html).
- Lines 109–114. Separate empty maps from malformed values using child process statuses. [Node child processes](https://nodejs.org/api/child_process.html).

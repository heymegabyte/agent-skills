## Design

Keep [OpenCode server hooks](https://opencode.ai/docs/build/plugins/server) opt-in with four absolute paths.
Keep the family allowlist and existing byte, timeout and exit-code policy.
After [child close](https://nodejs.org/api/child_process.html#event-close), validate the complete byte sequence with a
[fatal UTF-8 decoder](https://nodejs.org/api/util.html#class-utiltextdecoder).
Require the Python bridge’s final JSON store and 32-digit hexadecimal reference. Retention remains the bridge’s responsibility.

Keep original output on failure and record only bounded classifications and counters.
Isolate [environment overrides](https://nodejs.org/api/process.html#processenv) in tests and exercise malformed bridge responses with local fixtures.

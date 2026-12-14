## Reply lifecycle

- Review the [Codex event stream](https://developers.openai.com/codex/noninteractive/), [Claude streaming format](https://code.claude.com/docs/en/headless) and [turn-limit result](https://platform.claude.com/docs/en/agent-sdk/typescript). A command or usage record alone cannot establish a completed answer.
- Apply [JSON Lines framing](https://jsonlines.org/), check [JavaScript types](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse) and [Python JSON results](https://docs.python.org/3/library/json.html) and measure the existing 2 MiB record and 1 MiB answer limits in UTF-8 bytes with [Buffer](https://nodejs.org/api/buffer.html) and [Python encoding](https://docs.python.org/3/library/stdtypes.html).
- On a reported tool action discard pre-action narration. Stop fallback after an unsuccessful attempt that already reported tools. Replaying work with [side effects](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/) needs evidence that repetition is safe.
- Read [Node child status](https://nodejs.org/api/child_process.html) and [Python return codes](https://docs.python.org/3/library/subprocess.html) with parsed errors. Set [process.exitCode](https://nodejs.org/docs/latest-v24.x/api/process.html) so [buffered stdout](https://nodejs.org/api/stream.html) drains before termination.
- Regenerate the affected JavaScript from TypeScript using [Node type stripping](https://nodejs.org/api/module.html). Test the shipped entrypoint and Python with the same fixtures. The [Antigravity CLI overview](https://antigravity.google/docs/cli) does not establish a wire schema. Local success and failure fixtures define the tested envelope.

## Review scope

- cli.ts lines 1048–1294, cli.mjs 1046–1292 and cli.py 142–263 cover event types, text validation, command boundaries, usage and terminal outcomes.
- cli.ts 1295–1375 and cli.mjs 1293–1373 cover subprocess output, deadline and completion. The launcher still buffers child output before parsing. The reply limit does not cap total process memory.
- cli.ts 1946–1996, cli.mjs 1944–1994 and cli.py 450–480 cover attempt selection and retry. Only observed tool events can prevent replay. Side effects without an event remain unknowable.
- cli.ts 2121–2146, cli.mjs 2119–2144 and cli.py 514–526 cover output selection and shutdown. The existing narration filter is unchanged.
- test_cli_adapter.py lines 125–185 exercise eleven stream shapes per implementation. The original code failed 18 assertions and truncated one JSON response. An additional replay check observed two Python attempts and five JavaScript attempts before the retry guard.
- These are isolated synthetic CLI tests. They cannot certify every live provider version, remote delivery, provider routing or project configuration.

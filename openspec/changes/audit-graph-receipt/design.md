# Receipt projection boundaries

- Match the graph and terminal records exactly as control-plane/fleet.py does. Accept the producer's omitted model default only with matching Codex runtime evidence. Keep the 16 KiB host evidence limit separate from the compute receipt limit.
- Open each private directory once using [descriptor-relative operations](https://docs.python.org/3/library/os.html). Reject redirects and shared markers. Use bounded [JSON](https://docs.python.org/3/library/json.html) reads and project only existing counter names.
- Reject a zero derived span ID per [OpenTelemetry](https://opentelemetry.io/docs/specs/otel/trace/api/). Keep discovery's skip behavior for individual invalid runs. Reject duplicate traces across valid runs and withhold batches larger than the collector's 64 KiB input budget.
- Test the CLI and pure cloud validation function with isolated synthetic files. Never execute the credentialed cloud entrypoint.

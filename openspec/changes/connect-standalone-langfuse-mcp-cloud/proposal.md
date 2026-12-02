# Connect the standalone Langfuse MCP to US Cloud

## Problem and evidence

The owner Mac's standalone Langfuse MCP worker started on November 27.
Its socket health response still names `langfuse.megabyte.space` and reports
no credentials. The current source starts with the US Cloud default.
A fresh isolated JSON-RPC ingest returned `spooled: true` and created
one legacy JSONL event. It did not use the workstation queue that the
existing authenticated LaunchAgent replays. Refreshing the live process
would change its reported endpoint without proving trace delivery.

## Scope and ownership

The agent owning the RTK observability change owns this high-priority
workstation transport change end to end. Reuse the existing project-bound
US Cloud OTLP client, secret broker, and scheduled queue consumer.
Preserve standalone MCP response compatibility, fail-open behavior,
journal-based gateways, prior queue custody, and other broker services.
The authenticated workstation exporter and the retained MCP queue formats
are dependencies. Treat historical events as private until their export
scope has been verified.

## Acceptance

- The current Mac standalone socket reports the US Cloud origin and the
  actual authenticated transport or local queue state.
- A synthetic RTK event sent through that socket appears once in the
  expected Cloud project with matching allowlisted counters and no raw
  command, path, or output.
- Credential failure and transport timeout retain recoverable local
  evidence. Queue replay preserves concurrent writes and stable event IDs.
- Refresh the standalone worker with rollback evidence and verify the
  broker's other services and existing schedule stayed operational.

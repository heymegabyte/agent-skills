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

## Implementation and isolated verification

The standalone MCP now accepts an explicit numeric RTK payload. A private
owner-only marker or process override enables the workstation Cloud client
for the US Cloud origin. The client resolves the project keys through the
existing broker, sends only allowlisted counters under a fixed span name,
and uses the existing project queue when delivery fails. Legacy tool
calls and historical queues retain their previous local behavior.

The real JSON-RPC process test verified OTLP v4, broker credential lookup,
exclusion of arbitrary fields, HTTP and timeout fallback into the
private project queue, and local fallback when the origin is ineligible.
A separate isolated process used real broker credentials. Its trace
`0122a1c7dead17d06b039ac1c1c480f9` returned one US Cloud observation
`128a5f8046c3440c`: one eligible and one filtered command, 8,192 original
bytes and 512 presented bytes, with no input or output.

## Live Mac readback

Published source `038b7a5e` allowed the broker its own bounded key lookup.
Both real lookups took about 1.7 seconds under the singleton's environment.
The standalone process confirmed authenticated US Cloud configuration with
the revised bound. An owner-only enable marker was then installed, and the
broker respawned only its Langfuse child (760 to 65954). All five sockets
passed JSON-RPC ping, and the four peer workers retained their PIDs. The
existing queue consumer retained its 300-second interval and last exit 0.

The live socket reported Cloud enabled with credentials configured. Its
synthetic trace `9091ec42439b8a31257bf1afc372376b` reported delivered.
Cloud query returned exactly one matching observation
`4ba459e4a8a45e07`: one eligible and one filtered command, 6,144 raw and
440 presented bytes, and 9 ms. It contained none of the synthetic raw
input, output, title, or path. The opt-in can be rolled back by removing
the marker and allowing the broker to respawn only the Langfuse child.
Historical local MCP queues were not replayed.

## Scheduled queue consumer replay

A fresh MCP process used the real US Cloud project keys and the same
default queue path as the registered Mac LaunchAgent. Its test-only
transport raised a synthetic error, leaving one owner-only SQLite row
in a queue that was empty before the canary. The row's event ID hashed
to the exact MCP trace ID `02315115fdd34d8e5d711a1a55e240ba`.

A non-replacing kickstart of the existing LaunchAgent started run 1269.
It exited 0, retained its 300-second interval, and drained the queue to
zero. Cloud returned exactly one observation `d040101d15966d4c` with
the same trace ID, all five counters, and no input or output. The
earliest Cloud read found the observation before the full assertion
passed. Two later reads showed the complete metadata. This canary
injected a failure only into the disposable producer process.

## Worker rollback rehearsal

A disposable broker launched the exact installed broker program and
published MCP runner, with a second registered backend as a continuity
control. Both used private sockets and a disposable home. With the
owner-only marker installed, the Langfuse child reported US Cloud RTK
delivery enabled with fixture credentials. Moving the marker aside and
recycling only that child disabled delivery. Restoring the marker and
recycling the child again restored the enabled state. The original
listener inode and its 0600 mode were identical across both transitions.
The second backend kept its PID and answered a ping at every stage.
The legacy spool digest matched before and after all transitions.
The production broker was left in service with connected clients.

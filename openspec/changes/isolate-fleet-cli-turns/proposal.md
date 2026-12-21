# Isolate fleet CLI turns

## Why

- The Python adapter overlooked started tool calls and malformed events. A retry could repeat a partially executed task.
- Both launchers accepted prompt assignments as Paperclip environment values and exposed short Gemini prompts in process arguments. Longer prompts used persistent files.
- A missing policy or workspace could silently change how or where a child ran.

## What Changes

- Keep Paperclip authority with the executor and use one stdin message for Antigravity. Reject absent required inputs.
- Bound Python I/O and isolate diagnostics. Honor the tool boundary on failures.
- Check the TypeScript source, shipped JavaScript and standalone Python entry points against the same synthetic providers.

## Impact

- High priority for unattended work. Executors must provide Paperclip context directly. The supported Antigravity CLI must accept stream-json input.
- No account changes, real provider turns, remote deployments or credential reads in provider fixtures.

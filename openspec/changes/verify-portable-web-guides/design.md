# Portable website guidance

## Context

The three verified inputs are public SKILL.md files. The website guide comes from heymegabyte/theme.tools. The schema and renderer guides come from vercel-labs/json-render 0.24.0. The local editions rename the two generic skills, limit their scope and omit an optional external model example. The source repositories retain ownership.

## Decisions

- One selector plus one input stream identifies the entire operation. Bound the input at 32 KiB. No ambient defaults, arbitrary filesystem paths, partial stdout on validation failures, runtime downloads or caller-supplied hashes.
- Verify both ends of each transformation. Explicitly check the core section boundaries and confirm the final byte digest before emitting Markdown. The check operation accepts only final bytes and returns a receipt.
- Use the same content for native clients and personal uploads. Format changes such as a display title or a trailing newline require separate evidence. Never weaken a source check to fit a provider.
- Keep account selection, permission review, app eligibility and publication outside this helper. The user handles login and consent. A skill never grants a tool.

## Verification and recovery

Exercise the CLI with unknown names, broken, empty, extra and oversized input, including a prefix that must never be printed. Exercise the text transformation separately. Compare all published input pins to independently staged bytes and confirm the projected bytes against prior private installations. Run the portable catalog checks. If a new pin disagrees, retain the last verified release and use a new review. The command only writes to its standard streams.

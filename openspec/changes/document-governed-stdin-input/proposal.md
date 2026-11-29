## Why

Operators need a short example of how to supply pipeline input JSON on standard input and an explanation of how the hydration wrapper uses that path.

## What Changes

In `control-plane/RUNTIME.md`, add one runnable `--input -` example beside the existing file-based command, preserve that command verbatim, and add one sentence explaining the wrapper's validated JSON snapshot handoff on stdin.

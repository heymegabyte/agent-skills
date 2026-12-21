# Verify the Codex canary offline

Optimization removes the script's assertions. A failed search or an unrelated error can therefore pass the canary. A partial line can also stall the current reader indefinitely. Make the checks unconditional and bound response handling.

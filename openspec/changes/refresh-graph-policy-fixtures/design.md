# Test graph policy enforcement

Codex owns this change from design through verification. The Python adapter test executes its fixture at the repository root. Resolve the live test configuration relative to the test module because its subprocesses use temporary working directories.

Use normal checkpoint creation and state serialization for the negative control. A corrupt file might fail integrity checks before exercising the policy comparison. Check the exact reason and the absence of a binding on stdout.

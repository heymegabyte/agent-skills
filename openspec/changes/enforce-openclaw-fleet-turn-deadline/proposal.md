# Enforce the OpenClaw fleet deadline across fallback routes

The offline adapter fixture observed a Codex attempt and a Claude fallback both exhausting the same 0.5-second deadline allowance. The legacy Python adapter computes remaining time once before the fallback loop. The production JavaScript adapter likewise computes it before dispatch and uses the resulting timeout inside its candidate loop. Production deadline overrun has not yet been reproduced.

Use one absolute run deadline across attempts and recalculate remaining time before each child launch. Preserve provider order and process-group cleanup. Scope this fix to the existing OpenClaw backend and its legacy compatibility adapter. Prioritize it before adding more scheduled RTK canaries, since expired retries consume runner time and distort task-latency comparisons.

Accept when the fake primary times out and no post-deadline fallback starts, a fast failure leaves time for the approved fallback, the selected backend retains the original deadline status, and the production JavaScript and legacy Python fixtures agree. Keep one owner through implementation, rollout, and verification.

Both adapters now derive a monotonic deadline and recompute the remaining budget before each CLI launch. The JavaScript HTTP fallback checks the same deadline and caps the request by the remaining time. A timed-out attempt cannot be promoted to success by partial stdout. The nine offline integration tests passed, including both adapters exiting 124 without launching another route when a primary hangs after emitting a partial reply, and both using the expected Claude fallback after a fast primary failure. The integration suite now runs in hosted control-plane CI. Production rollout and live verification remain open.

# Cleanup ownership

Transfer the process handle once to cleanup. Attempt graceful group termination and bounded escalation. Only an absent process group confirms disappearance after permission denial. Avoid sending another destructive signal to a group of uncertain ownership.

Keep live denial and persistent uncertainty visible in the existing private error record. The adapter cannot guarantee cleanup of unowned processes. Use isolated subprocess fixtures and controlled system-call outcomes to distinguish transient teardown from enduring denial.

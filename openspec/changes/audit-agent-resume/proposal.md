## Why

Resume reads a shared temporary path four times and prints raw values. Readers can see inconsistent records or misleading terminal output.

## What changes

Read one bounded record through a checked descriptor and label the rendered progress as untrusted. Preserve the default path and explicit filename interface.

## Decisions

Use the caller's module metadata. Node 24.2 and 22.18 added a native main flag that distinguishes the entry module from imports even when arguments resemble paths. A false flag is authoritative. Retain the physical path check for older Node releases with no flag. Exclude obvious eval, print and URL variant cases from that fallback.

## Limitations

Legacy argument checks cannot prove module identity if a caller rewrites process arguments. Use native detection where available. Direct symlink launches must still work for installed checkout aliases.

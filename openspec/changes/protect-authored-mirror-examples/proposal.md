## Why

The generator treats a banner in a Markdown example as proof of ownership. Refresh can overwrite an authored skill or delete an unrelated file. The policy updater also ignores authored files quoting that text.

## What Changes

Require generator metadata and the actual body banner before replacing or pruning mirrors. Limit policy exclusions to mirror paths with a genuine header. Test both layouts, examples and repeated refresh.

## Impact

High priority for preventing lost local edits. Preserve release bytes, CLI arguments and the separate generator and policy roles. No live installation or publication to a package registry.

## Why

OpenCode 1.19.5 disables external plugins in pure mode. The DeepSeek launcher currently stages its RTK plugin and recovery store when RTK is requested alongside pure mode. Native OpenCode then skips that plugin. The Paperclip inventory control demonstrated the same suppression for the Context Mode plugin.

## What changes

Keep the caller's OpenCode mode and permissions intact. If RTK presentation is requested in pure mode, report the raw-output fallback and skip staging the interception plugin and its recovery store. Preserve a separately supplied graph configuration and pass through the original arguments.

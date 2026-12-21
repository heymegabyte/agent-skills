## Why

Four Paperclip tool responses still recommend a retired Workers AI speech route.
That would direct callers toward a failed request and obscure the need to check local synthesis support.

## What Changes

Keep VoiceKit first and expose only a conditional local Piper fallback in both adapters.
Preserve the preview, delivery and balance semantics. Verify the returned plans through isolated standard input and output.

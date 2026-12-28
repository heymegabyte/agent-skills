# Verify Paperclip stdio exchanges

The runner echoed arbitrary protocol versions and dispatched uninitialized calls. Five adapters and
the missing driver fallback reported success without observing a service. Wiki sync submitted a write
before receiving initialization and passed errors through with exit status zero.

Validate requests before dispatch. Make unobserved status explicit. Require evidence for wiki delivery.
Preserve the standalone runner, existing tool names and delegated server entry points.

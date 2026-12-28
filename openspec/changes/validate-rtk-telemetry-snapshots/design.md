# Source validation and retention

Use the bounded descriptor reader for both legacy counts and imports. Require regular single-link files, reject redirected snapshot roots and compare identities and metadata before and after reading. Reject invalid UTF-8 before decoding. Keep diagnostics compatible with legacy permissions while imports require private files.

Sort the validated rows by timestamp. Inspect the adjacent records across the retention boundary before discarding older data. Follow the existing journal rule for matching Langfuse and eight-pillar trace IDs. Leave published migration signatures and live stores untouched.

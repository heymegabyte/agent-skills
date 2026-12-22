## Why

Updating a photo report in place keeps old file permissions and writes through links. A failed write can also leave truncated evidence.

## What changes

Replace regular reports privately and fail closed for nonregular destinations. Keep the report schema and inventory output stable.

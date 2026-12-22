# Design

## Decisions

Load local templates once per invocation. Substitute named slots in one pass so inserted data cannot expand a second placeholder. Keep provider text on one line in prose and encode command delimiters. Keep the curl example independent of spec values except the enumerated HTTP verb. Require trusted single-request configuration and use normal client permissions.

The inventory uses named counts and digests. Compare service membership against files before compiling clients. Preserve operation and alias ordering and the original digests.

## Risks and rollback

A generated draft still requires a trusted reviewer. Plain descriptions can mislead an agent and a user-supplied curl configuration can change behavior. Require a reviewed destination, verified authentication and authorization for each operation. Regenerate in a separate directory and retain the previous generation for rollback.

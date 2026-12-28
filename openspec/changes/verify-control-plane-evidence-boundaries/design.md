## Decisions

Use the existing recorded-instant validator and a closed status mapping. Require the same SHA-256 representation as the estate doctor. Recompute the digest when a complete doctor report supplies its results. A three-field summary supports format checks only.

Record the device and inode of each canonical root at setup. Check them before creating any proposal directory. Preserve no-overwrite publication with an exclusive scratch file and a hard link. Compare existing content as bytes and keep the original on conflict.

## Limits

These checks detect replacement between setup and invocation. They do not provide an operating system sandbox against concurrent directory changes. Trusted host provisioning remains responsible for directory ownership.

## Publication

Inspect the destination without following its final link. Write a fresh file with mode 0600 in a private temporary directory under the project root and rename it into place. Remove staging files on exit.

## Limits

The project root must be trusted. Concurrent publishers can replace each other. POSIX mode bits do not provide equivalent ACL guarantees on Windows. A publication error makes an otherwise successful review incomplete. An existing rejection retains its failure status.

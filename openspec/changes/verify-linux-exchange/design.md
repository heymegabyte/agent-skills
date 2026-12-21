## Platform support

Prefer the libc wrapper. On LP64 Linux use the kernel entry only for an explicitly identified ABI. The kernel tables assign [276 on arm64](https://github.com/torvalds/linux/blob/master/scripts/syscall.tbl) and [316 on x86-64](https://github.com/torvalds/linux/blob/master/arch/x86/entry/syscalls/syscall_64.tbl). Unsupported systems fail before moving a checkout.

## Ownership

Accept direct repositories or exact absolute links to the expected retained revision. Require private revision and rollback parents. Check both participants again before exchange. Operators must still quiesce external writers. Preserve the existing rollback policy on status checks.

## Verification

Use temporary Git fixtures for unmanaged aliases, private slots and clean round trips. Run the native Linux test with injected validation failure, inode restoration and rollback. Verify unrelated architectures fail closed.

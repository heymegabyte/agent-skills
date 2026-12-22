## File identity

The existing path validation rejects identical repository path strings.
A selected installation root can still point back to the checkout.
[Hard links](https://man7.org/linux/man-pages/man2/link.2.html) can also expose a file under another path.

Keep device and inode values from the existing [filesystem checks](https://nodejs.org/api/fs.html) using bigint precision.
Report drift without a repair command when both exact inputs identify the same file.
The stable checkout assumption remains in effect. No caller files are modified.

## Verification

Test shared roots, symlinked roots, hard links and independent copies with the same names.
Compare real managed-block reports before and after the change and verify CLI status with disposable inputs.

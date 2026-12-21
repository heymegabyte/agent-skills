# Serialize initial journal publication

## Evidence

- On this Mac two of 1,600 subprocesses failed with ENOENT on the first journal open. With the directory lock, all 50 groups of 32 writers persisted the exact expected reasons.
- A second directory descriptor now tests exclusion during open and release after publication. The subprocess test compares stdout with the durable records.
- Lock order is directory then journal. Retain the file lock for compatibility with older writers. Require a local filesystem with advisory directory locks. This cannot coordinate uncooperative writers.
- Confidence is 0.95 for the tested host. See the [locking contract](https://man7.org/linux/man-pages/man2/flock.2.html) for differences on network filesystems.

## Section review

### bin/workflow-fallback.py

- Lines 42–59. Lock the checked directory before creating the journal. Preserve relative open and link protections. [Python file descriptors](https://docs.python.org/3/library/os.html).
- Lines 60–77. Keep both locks through validation and durable flush, then release through descriptor closure. [Python flock](https://docs.python.org/3/library/fcntl.html).

### control-plane/tests/test_workflow_fallback.py

- Lines 220–247. Probe with an independent open descriptor while intercepting the journal open, then verify release. [Python mock](https://docs.python.org/3/library/unittest.mock.html).

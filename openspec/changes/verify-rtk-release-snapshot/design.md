# Verified RTK release snapshots

- The installer and doctor select the executable directly from the bytes checked against a pinned archive digest. A cache path can change after lookup, so each consumer checks the snapshot it uses.
- Download and expanded limits are 32 MiB and 64 MiB. The regular executable must be unique and at most 48 MiB. These local limits leave room above the eight tested payloads. Extraction holds bounded buffers in memory.
- GitHub release metadata matched all eight archive digests. Fresh downloads of both versions on four targets each passed selection. The largest compressed asset was 6,200,491 bytes and the largest executable was 13,988,600 bytes.
- A disposable Apple silicon home exercised offline setup, staging, activation twice, rollback and removal with copies of both cached archives. The other architectures received archive checks only.
- Keep the pinned versions unchanged. Existing symlinked managed directories require a real installation prefix. Cache publication uses hard links within the same filesystem.
- Advisory locking coordinates cooperating writers on a trusted host. Path checks and comparisons around the version probe cannot guarantee isolation from arbitrary concurrent same-user modifications.

## Section review

### bootstrap/install-rtk.py

- Lines 1–22. Select the artifact using the host system and architecture. [docs.python.org](https://docs.python.org/3/library/platform.html).
- Lines 23–43. Keep the declared release and four platform pins. [github.com](https://github.com/rtk-ai/rtk/releases/tag/v1.2.1).
- Lines 44–68. Keep the candidate manifest separate from default activation. [github.com](https://github.com/rtk-ai/rtk/releases/tag/v1.3.0).
- Lines 69–73. Compare local limits with published archive sizes and digests. [docs.github.com](https://docs.github.com/en/rest/releases/assets).
- Lines 74–87. Check the bounded snapshot against its release digest. [docs.python.org](https://docs.python.org/3/library/hashlib.html).
- Lines 88–98. Bound decompression and handle truncated or corrupt gzip input. [docs.python.org](https://docs.python.org/3/library/gzip.html).
- Lines 99–110. Reject ambiguous names, sparse files and unexpected member types. [docs.python.org](https://docs.python.org/3/library/tarfile.html).
- Lines 111–127. Compare executable content and file identity on a bounded read. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 128–136. Stop copying as soon as the transfer exceeds its budget. [docs.python.org](https://docs.python.org/3/library/io.html).
- Lines 137–152. Keep offline lookup separate from the single redirect retry. [docs.python.org](https://docs.python.org/3/library/urllib.request.html).
- Lines 153–163. Publish verified bytes without overwriting a competing entry. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 164–181. Check the lock owner and link count and confirm identity after acquisition. [docs.python.org](https://docs.python.org/3/library/fcntl.html).
- Lines 182–198. Preserve unrelated activation paths and compare the expected previous pin. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 199–219. Reject malformed replacement identifiers before fetching. [docs.python.org](https://docs.python.org/3/library/re.html).
- Lines 220–234. Prepare the candidate in the destination filesystem and verify its version. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 235–255. Serialize publication and reject unsafe managed entries. [docs.python.org](https://docs.python.org/3/library/stat.html).
- Lines 256–267. Replace the managed symlink only after the executable is ready. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 268–284. Remove only the matching activation and retain the cache. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 285–311. Keep staging, promotion and rollback mutually exclusive. [docs.python.org](https://docs.python.org/3/library/argparse.html).
- Lines 312–341. Select the previous release and propagate setup failures through the CLI. [docs.python.org](https://docs.python.org/3/library/subprocess.html).

### control-plane/rtk-doctor.py

- Lines 28–40. Select the expected release from the supplied platform manifest. [docs.python.org](https://docs.python.org/3/library/platform.html).
- Lines 41–51. Compare bytes before and after the version probe and confirm the resolved path. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 52–62. Return verified release metadata only after the checks succeed. [docs.github.com](https://docs.github.com/en/rest/releases/assets).

### tests/rtk-installer.test.py

- Lines 1–22. Load the real tools with a synthetic release fixture. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 23–33. Construct archives with explicit member ordering. [docs.python.org](https://docs.python.org/3/library/tarfile.html).
- Lines 34–47. Isolate each prefix and redirect setup output. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 48–60. Substitute the archive after lookup and require rejection. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 61–73. Reject duplicate executables in both consumers. [docs.python.org](https://docs.python.org/3/library/tarfile.html).
- Lines 74–84. Protect an indirectly active binary during staging. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 85–93. Keep redirected release directories untouched. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 94–102. Reject a hard-linked activation lock before publication. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 103–113. Exercise the download boundary with a small in-memory response. [docs.python.org](https://docs.python.org/3/library/io.html).
- Lines 114–125. Simulate a competing cache entry during the transfer. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 126–136. Interrupt a response and verify temporary output cleanup. [docs.python.org](https://docs.python.org/3/library/urllib.error.html).
- Lines 137–144. Check expansion and member limits independently. [docs.python.org](https://docs.python.org/3/library/gzip.html).
- Lines 145–153. Change the staged binary immediately after a successful probe. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 154–167. Require degraded provenance when a probe changes the installed executable. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).

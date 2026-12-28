# Recovery integrity and evidence

- Keep local recovery available without rerunning the command. Invalid previews fall back to the original. Observation failures are best effort.
- Directory descriptors anchor file access. Shared directory locks let readers coexist. Exclusive cleanup skips active stores and checks the legacy writer lock.
- Locks coordinate cooperating processes. They cannot defend against arbitrary code running as the same user. The preview size check runs after subprocess capture.
- Seven original failures, two additional controls and nine installed RTK probes used temporary stores. Claude events were synthetic. No live session was inspected.

## Section review

### control-plane/rtk-claude.py

- Lines 1–32. Keep hook receipts independent of output replacement and bound the encoded row. [code.claude.com](https://code.claude.com/docs/en/hooks).
- Lines 33–51. Serialize observation metadata without raw command output. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 52–80. Traverse native paths with directory descriptors and no-follow opens. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 81–108. Check the persisted path against the expected session. [docs.python.org](https://docs.python.org/3/library/os.path.html).
- Lines 109–141. Compare timestamps and link identity while preserving the verified native link pair. [man7.org](https://man7.org/linux/man-pages/man2/stat.2.html).
- Lines 142–163. Yield when another configured hook owns the event. [code.claude.com](https://code.claude.com/docs/en/hooks-guide).
- Lines 164–170. Reject duplicate object fields at every nesting level. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 171–241. Limit input and separate failure receipts from successful Bash responses. [code.claude.com](https://code.claude.com/docs/en/hooks).
- Lines 242–284. Measure elapsed time and keep the original available for recovery. [docs.python.org](https://docs.python.org/3/library/time.html).
- Lines 285–320. Allow native presentation to stand when a replacement is unsuitable. [code.claude.com](https://code.claude.com/docs/en/hooks).

### control-plane/rtk_artifacts.py

- Lines 1–23. Use nonblocking opens and decline final symlinks. [man7.org](https://man7.org/linux/man-pages/man2/open.2.html).
- Lines 24–29. Require a single owned regular file and permit readable legacy PID markers. [docs.python.org](https://docs.python.org/3/library/stat.html).
- Lines 30–50. Check byte count and metadata before returning a bounded read. [man7.org](https://man7.org/linux/man-pages/man2/stat.2.html).
- Lines 51–61. Release advisory locks by closing the descriptor. [docs.python.org](https://docs.python.org/3/library/fcntl.html).
- Lines 62–77. Match device and inode before store operations. [docs.python.org](https://docs.python.org/3/library/os.path.html).
- Lines 78–109. Serialize retention and exclusively create the original under the opened directory. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 110–127. Check capacity under the journal lock and skip incomplete tails. [docs.python.org](https://docs.python.org/3/library/fcntl.html).
- Lines 128–147. Parse complete decimal rows and enforce byte ranges. [docs.python.org](https://docs.python.org/3/library/re.html).
- Lines 148–154. Limit recovery names to the generated hexadecimal form. [docs.python.org](https://docs.python.org/3/library/uuid.html).
- Lines 155–168. Create private run directories and exclusive owner files relative to their parent. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 169–203. Require a missing process and a complete old inventory before cleanup. [www.man7.org](https://www.man7.org/linux/man-pages/man2/kill.2.html).
- Lines 204–218. Skip contested runs without waiting. [man7.org](https://man7.org/linux/man-pages/man2/flock.2.html).

### control-plane/rtk_output.py

- Lines 1–66. Restrict filtering to recognized command families. [docs.python.org](https://docs.python.org/3/library/re.html).
- Lines 67–88. Keep run and version provenance separate from command text. [github.com](https://github.com/rtk-ai/rtk).
- Lines 89–123. Preserve input bytes when presentation cannot safely handle them. [docs.python.org](https://docs.python.org/3/library/io.html).
- Lines 124–140. Check filter exit status, diagnostics, binary output and size before accepting a preview. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 141–173. Keep recovery details and the final search match alongside useful previews. [github.com](https://github.com/rtk-ai/rtk).

### control-plane/rtk-recover.py

- Lines 1–32. Reject blank paths, conflicting modes and multiline markers before accessing storage. [docs.python.org](https://docs.python.org/3/library/argparse.html).
- Lines 33–44. Keep statistics machine readable and report recovery failures separately. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 45–53. Flush original or matching bytes before recording their count. [docs.python.org](https://docs.python.org/3/library/sys.html).

### tests/rtk-recovery.test.py

- Lines 1–32. Isolate each case in a temporary directory. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 33–49. Exercise multiple names for a sensitive inode. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 50–70. Cover both a symlink and an ordinary replacement directory. [docs.python.org](https://docs.python.org/3/library/os.path.html).
- Lines 71–86. Change a real file between metadata inspection and reading. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 87–98. Leave one byte free and check that a complete observation cannot fit. [docs.python.org](https://docs.python.org/3/library/io.html).
- Lines 99–115. Hold the legacy lock and check malformed owner data after releasing it. [docs.python.org](https://docs.python.org/3/library/fcntl.html).
- Lines 116–130. Submit duplicate fields and deeply nested JSON to the hook. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 131–147. Simulate a successful filter returning binary data. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 148–161. Check argument errors through the executable entry point. [docs.python.org](https://docs.python.org/3/library/argparse.html).

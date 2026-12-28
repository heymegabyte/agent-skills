# Preserve durable memory outcomes

## Verification boundaries

- The original fixture runs reproduced incomplete successes, stale approvals, misplaced trust in local files and appends to unsafe journal tails.
- The Cognee source permits completed calls with a later error or no newly processed rows. The CLI requires one verified item to record success for a fresh dispatch.
- Missing confirmation leaves a pending record. Check the selected dataset and document before reconciling. Never blindly repeat the operation or automatically delegate the write.
- A new replacement ID incorporates the accepted predecessor. Receipts bind to the expected key. Legacy receipts lack this binding until their next replacement and cannot prove their original placement.
- Completion JSON accepts only completed, reviewed, kind, finding and verification. Duplicate names, unsupported fields and invalid Unicode fail before backend initialization.
- The fallback publisher validates the tail while holding its lock. It reads at most 65,537 bytes and accepts entries up to 65,536 bytes including the newline. It does not verify older history.
- Offline confidence is 0.93. The focused tests use temporary files, controlled consumers and asynchronous doubles. Eight fresh Python processes also exercised the CLI using a temporary backend.
- No staged Cognee installation was available in the test environment. These checks establish local receipt behavior only. The upstream links are current source references and can change.

## Section review

### bin/cognee-memory.py

- Lines 1–31. Filter transient diagnostics with anchored multiline expressions. [docs.python.org](https://docs.python.org/3/library/re.html).
- Lines 32–43. Propagate publisher errors and report fallback only on success. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 44–70. Set the Hugging Face offline flag before importing the backend. [huggingface.co](https://huggingface.co/docs/huggingface_hub/package_reference/environment_variables).
- Lines 71–82. Check ownership, permission bits and directory type before using a private store. [docs.python.org](https://docs.python.org/3/library/stat.html).
- Lines 83–88. Normalize nonzero native UUIDs before persistence. [docs.python.org](https://docs.python.org/3/library/uuid.html).
- Lines 89–112. Require a completed single item for the chosen dataset with no reported failure. [raw.githubusercontent.com](https://raw.githubusercontent.com/topoteretes/cognee/main/cognee/api/v1/remember/remember.py).
- Lines 113–117. Filter blank recall evidence before kickoff selection. [raw.githubusercontent.com](https://raw.githubusercontent.com/topoteretes/cognee/main/cognee/api/v1/recall/recall.py).
- Lines 118–130. Reject repeated names and nonstandard numeric constants while parsing. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 131–146. Inspect the opened descriptor and reject shared, nonregular and redirected receipts. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 147–163. Publish the flushed receipt by replacing a sibling file and syncing the directory. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 164–167. Keep user-resolvable conflicts separate from uncertain writes. [docs.python.org](https://docs.python.org/3/library/exceptions.html).
- Lines 168–190. Validate current and historical receipt fields and reject mismatched claim keys. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 191–204. Require the same document and dataset and check for errors after a rebuild. [raw.githubusercontent.com](https://raw.githubusercontent.com/topoteretes/cognee/main/cognee/api/v1/update/result.py).
- Lines 205–226. Hold the exclusive nonblocking lock during reservation and dispatch. [docs.python.org](https://docs.python.org/3/library/fcntl.html).
- Lines 227–245. Require a current accepted ID before any native document replacement. [raw.githubusercontent.com](https://raw.githubusercontent.com/topoteretes/cognee/main/cognee/api/v1/update/update.py).
- Lines 246–266. Include the prior accepted ID in new revision identities and preserve provenance. [docs.python.org](https://docs.python.org/3/library/hashlib.html).
- Lines 267–274. Retain pending state across uncertain writes and reuse only completed receipts. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 275–294. Run the chosen backend operation once and publish success after confirmation. [docs.python.org](https://docs.python.org/3/library/asyncio-runner.html).
- Lines 295–310. Restrict kickoff to two short evidence excerpts. [raw.githubusercontent.com](https://raw.githubusercontent.com/topoteretes/cognee/main/cognee/api/v1/recall/recall.py).
- Lines 311–341. Require a reviewed completion record and valid UTF-8 content. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 342–365. Separate mutually exclusive resolution modes and validate the requested dataset. [docs.python.org](https://docs.python.org/3/library/argparse.html).
- Lines 366–395. Constrain claim and provenance inputs before store access. [docs.python.org](https://docs.python.org/3/library/re.html).
- Lines 396–402. Enforce byte limits and strict UTF-8 on standard input. [docs.python.org](https://docs.python.org/3/library/io.html).
- Lines 403–415. Reject malformed completions before opening the store and separate setup failure. [docs.python.org](https://docs.python.org/3/library/exceptions.html).
- Lines 416–457. Keep machine-readable results on stdout and avoid fallback writes after dispatch. [docs.python.org](https://docs.python.org/3/library/contextlib.html).

### bin/workflow-fallback.py

- Lines 1–26. Keep service choices and permitted next tiers explicit. [docs.python.org](https://docs.python.org/3/library/argparse.html).
- Lines 27–41. Read at most one bounded tail window and require a complete JSON object with a banner. [jsonlines.org](https://jsonlines.org/).
- Lines 42–57. Resolve the journal relative to the checked directory and reject symbolic links. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 58–75. Serialize validation and append under the same lock and flush before reporting success. [docs.python.org](https://docs.python.org/3/library/fcntl.html).
- Lines 76–91. Construct a timestamped event from the selected service and validated reason. [docs.python.org](https://docs.python.org/3/library/datetime.html).
- Lines 92–112. Emit a matching banner only when the private journal accepted the event. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).

### control-plane/tests/test_cognee_memory.py

- Lines 1–19. Load the CLI module by filesystem path for isolated tests. [docs.python.org](https://docs.python.org/3/library/importlib.html).
- Lines 20–28. Check directory privacy and symbolic link rejection in a temporary store. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 29–63. Prove duplicate and pending states do not call the asynchronous backend twice. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 64–93. Simulate CLI input and capture bounded kickoff output. [docs.python.org](https://docs.python.org/3/library/io.html).
- Lines 94–148. Test reviewed completion records and all supported finding categories. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 149–202. Reject diagnostic transcripts in raw and structured input. [docs.python.org](https://docs.python.org/3/library/re.html).
- Lines 203–231. Verify explicit retention without additional writes. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 232–272. Assert replacement uses the existing document and preserves source history. [raw.githubusercontent.com](https://raw.githubusercontent.com/topoteretes/cognee/main/cognee/api/v1/update/update.py).
- Lines 273–311. Check uncertain writes never delegate to another backend. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 312–344. Model a single native document and a completed write response. [raw.githubusercontent.com](https://raw.githubusercontent.com/topoteretes/cognee/main/cognee/api/v1/remember/remember.py).
- Lines 345–373. Exercise postprocessing errors, dataset mismatch, missing items and invalid IDs. [raw.githubusercontent.com](https://raw.githubusercontent.com/topoteretes/cognee/main/cognee/api/v1/remember/remember.py).
- Lines 374–384. Verify that returning to a value does not revive older approvals. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 385–393. Keep a failed update pending even after a nominal rebuild. [raw.githubusercontent.com](https://raw.githubusercontent.com/topoteretes/cognee/main/cognee/api/v1/update/result.py).
- Lines 394–406. Preserve malformed receipts without dispatching updates. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 407–418. Refuse shared files and overly broad receipt permissions. [docs.python.org](https://docs.python.org/3/library/stat.html).
- Lines 419–424. Reject duplicate keys, nonstandard numbers and extra fields. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 425–448. Reject a valid receipt copied to a different claim key. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 449–459. Accept historical records and add key binding only on a confirmed revision. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 460–468. Ensure a busy store does not dispatch a competing write. [docs.python.org](https://docs.python.org/3/library/fcntl.html).
- Lines 469–493. Treat whitespace-only recall as missing evidence. [raw.githubusercontent.com](https://raw.githubusercontent.com/topoteretes/cognee/main/cognee/api/v1/recall/recall.py).

### control-plane/tests/test_workflow_fallback.py

- Lines 1–24. Exercise the publisher through its subprocess entry point. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 25–42. Compare all concurrent banners with the persisted event set. [docs.python.org](https://docs.python.org/3/library/concurrent.futures.html).
- Lines 43–55. Refuse invalid routes and symbolic journal destinations. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 56–77. Use a temporary Git repository for cross-consumer verification. [git-scm.com](https://git-scm.com/docs/git-init).
- Lines 78–154. Use a bound local port and controlled fixtures for unavailable providers. [docs.python.org](https://docs.python.org/3/library/socket.html).
- Lines 155–188. Verify each consumer emits exactly one matching fallback banner. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 189–203. Preserve hard-linked, partial and malformed journal bytes. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 204–219. Exercise histories larger than the tail window and refuse oversized records. [jsonlines.org](https://jsonlines.org/).

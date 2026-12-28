# October OpenClaw evidence review

Run these checks from the checkout root with Python 3.11 or later.

```sh
python3 -B control-plane/verify_research.py
python3 -B tests/openclaw-archive.test.py
python3 -B -m unittest discover -s control-plane/tests -p test_research_record.py
```

The two frozen JSON inputs match the versions introduced in Git at f218843987ac5a74e7e802db92a511c23cb1b351 and 7392cac22b48c11374c7de0f4398ccce4ec9f191 respectively. The fingerprints use UTF-8 encoded compact Python JSON with sorted object keys. Array order and scalar types matter. Review any future amendment against the original Git records before changing a fingerprint.

This is a consistency check within one checkout. Anyone who can rewrite both the verifier and evidence can also change the expected digests. It does not establish who performed log removal, whether copies survive, whether credentials have since rotated or whether a provider works today. The historical notes include earlier deletions without corresponding rows in this sample. Exclude them from its counts.

## Section review

### control-plane/research/openclaw-optimization/incident-containment.json

- Lines 1–4. The bounded query considered 99 completed runs across seven approved repositories. [docs.github.com](https://docs.github.com/en/rest/actions/workflow-runs).
- Lines 5–10. One unavailable log has no verified deletion outcome. [docs.github.com](https://docs.github.com/en/actions/how-tos/monitor-workflows/use-workflow-run-logs).
- Lines 11–52. Three reported removals concern workflow logs. [docs.github.com](https://docs.github.com/en/rest/actions/workflow-runs).
- Lines 53–82. Keep five unavailable logs in the unknown group. [docs.github.com](https://docs.github.com/en/actions/how-tos/monitor-workflows/use-workflow-run-logs).
- Lines 83–138. Four rows record exposed names and deletion flags without values. [docs.github.com](https://docs.github.com/en/actions/reference/security/secure-use).
- Lines 139–194. Four additional rows describe the same exposure categories. [docs.github.com](https://docs.github.com/en/actions/concepts/security/secrets).
- Lines 195–222. Two reported removals remain separate from the following targeted scan. [docs.github.com](https://docs.github.com/en/rest/actions/workflow-runs).
- Lines 223–228. Zero matching headers cannot establish absence of other exposure. [docs.github.com](https://docs.github.com/en/actions/reference/security/secure-use).
- Lines 229–258. The final two records bring the total to 22 distinct run IDs and provide no job IDs. [docs.github.com](https://docs.github.com/en/rest/actions/workflow-jobs).

### control-plane/research/openclaw-optimization/live-validation.json

- Lines 1–4. Keep the read-only October rollout separate from containment. [docs.github.com](https://docs.github.com/en/rest/actions/workflow-runs).
- Lines 5–17. Compare the first project record with its rollout link and preserve the unknown adapter revision. [docs.github.com](https://docs.github.com/en/rest/actions/artifacts).
- Lines 18–30. The second artifact gives the upper bound for packet bytes. [docs.github.com](https://docs.github.com/en/actions/concepts/workflows-and-actions/workflow-artifacts).
- Lines 31–43. The onboarding artifact gives the lower bound. [docs.github.com](https://docs.github.com/en/actions/concepts/workflows-and-actions/workflow-artifacts).
- Lines 44–51. Keep the broker result outside the three project packet measurements. [docs.github.com](https://docs.github.com/en/rest/actions/workflow-runs).
- Lines 52–53. The captured plugin observation belongs to its own probe. [docs.openclaw.ai](https://docs.openclaw.ai/tools/plugin).
- Lines 54–56. Workflow status and implementation pin describe the recorded date. [docs.github.com](https://docs.github.com/en/rest/actions/workflows).
- Lines 57–58. Do not infer a successful provider invocation from a configured integration. [infisical.com](https://infisical.com/docs/documentation/platform/secret-rotation/overview).

### control-plane/research/openclaw-optimization/VALIDATION.md

- Lines 1–6. Retain the recorded suite count as historical evidence. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 7–9. Separate health and runtime probes. [docs.openclaw.ai](https://docs.openclaw.ai/gateway/health).
- Lines 10–11. Distinguish skill inventory from runtime eligibility. [docs.openclaw.ai](https://docs.openclaw.ai/tools/skills).
- Lines 12–15. Runner and broker availability are bounded observations. [docs.github.com](https://docs.github.com/en/actions/concepts/runners/self-hosted-runners).
- Lines 16–21. Keep initial attempts distinct from completed rollout checks. [docs.github.com](https://docs.github.com/en/rest/actions/workflow-runs).
- Lines 22–23. The historical job hook change and rotation obligation are separate actions. [docs.github.com](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/run-scripts).
- Lines 24–30. Reconcile reported deletions, unavailable logs and zero matches without classifying the other 77 runs. [docs.github.com](https://docs.github.com/en/actions/reference/security/secure-use).
- Lines 31–33. Document offline verification of the preserved inputs. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 34–35. Captured plugins may have different source paths. [docs.openclaw.ai](https://docs.openclaw.ai/tools/plugin).
- Lines 36–44. Compare every rollout link, runtime label and success marker in order. [docs.github.com](https://docs.github.com/en/rest/actions/workflow-runs).
- Lines 45–46. Recompute the recovery packet range only from project artifacts. [docs.github.com](https://docs.github.com/en/actions/concepts/workflows-and-actions/workflow-artifacts).
- Lines 47–47. Keep the historical implementation revision distinct from current service state. [docs.github.com](https://docs.github.com/en/rest/actions/workflows).

### control-plane/research/openclaw-optimization/_ideas.md

- Lines 182–185. Review the recorded hook scope against runner script behavior. [docs.github.com](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/run-scripts).
- Lines 186–187. Credential retrieval and rotation require different evidence. [infisical.com](https://infisical.com/docs/documentation/platform/secret-rotation/overview).
- Lines 188–190. Count distinct run identifiers and preserve the distinction between recorded log deletions and earlier claims. [docs.github.com](https://docs.github.com/en/rest/actions/workflow-runs).

### control-plane/verify_research.py

- Lines 1–15. Use local standard library parsing and explicit failure checks. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 16–33. Check the research date, source identity and selection counts. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 34–52. Require paired rows and decisions to have equal lengths. [docs.python.org](https://docs.python.org/3/library/functions.html).
- Lines 53–66. Compare decision details and source links with Markdown content. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/).
- Lines 67–79. Bind the dated facts to the historical workflow summary. [docs.github.com](https://docs.github.com/en/rest/actions/workflows).
- Lines 80–95. Reject duplicate keys and numeric overflow on every JSON input. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 96–100. Fingerprint deterministic serialized observations. [docs.python.org](https://docs.python.org/3/library/hashlib.html).
- Lines 101–114. Compare frozen records before classifying individual runs. [docs.github.com](https://docs.github.com/en/rest/actions/workflow-runs).
- Lines 115–125. Keep rotation outstanding and require the reported denominator. [docs.github.com](https://docs.github.com/en/actions/reference/security/secure-use).
- Lines 126–134. Compare each outcome count to the bounded narrative. [docs.github.com](https://docs.github.com/en/actions/how-tos/monitor-workflows/use-workflow-run-logs).
- Lines 135–146. Match runtime labels and links in the rollout table. [docs.python.org](https://docs.python.org/3/library/re.html).
- Lines 147–155. Check header scope and derive recovery sizes from recorded artifacts. [docs.github.com](https://docs.github.com/en/rest/actions/artifacts).
- Lines 156–175. Fail closed with a fixed diagnostic that omits payloads and file contents. [docs.python.org](https://docs.python.org/3/library/json.html).

### tests/openclaw-archive.test.py

- Lines 1–22. Isolate mutable fixture copies with automatic cleanup. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 23–32. Bound command duration and check exit status and diagnostic streams. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 33–42. Apply each change to an independent copy of the original record. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 43–52. Accept key reordering and reject a missing input. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 53–66. Exercise run identity, classification, omitted evidence and unexpected content. [docs.github.com](https://docs.github.com/en/rest/actions/workflow-runs).
- Lines 67–78. Detect changed artifacts, outcomes and captured adapter identity. [docs.github.com](https://docs.github.com/en/actions/concepts/workflows-and-actions/workflow-artifacts).
- Lines 79–98. Reject a rotation claim and inconsistent narrative or runtime labels. [docs.github.com](https://docs.github.com/en/actions/reference/security/secure-use).
- Lines 99–114. Reject repeated fields and nonfinite numbers including overflowing exponents. [docs.python.org](https://docs.python.org/3/library/json.html).

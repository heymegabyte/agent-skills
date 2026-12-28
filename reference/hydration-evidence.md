# Decision evidence for prompt hydration

Run `emdash-hydrate-prompt --prompt-stdin --format json` from the target checkout.
Inspect `decisionReadiness.blockers`. Files discovered in OpenSpec, installed packages and available
providers identify where to look. They cannot satisfy the review on their own.

## Prepare a review

- Use the exact original request, including trailing newlines. An architect assignment must come from
  the user. A supported opening is “You are the architect.” Never insert one to clear a blocker.
- Retain reviewed, non-sensitive source snapshots or notes in the checkout. Include the exact affected
  source and test paths for implementation decisions. Keep secrets and private configuration out.
- Supply an array through `--decision-evidence PATH` or the library's `researchReceipts` field.
  Each entry uses the [receipt schema](../schemas/hydrated-prompt.schema.json).
- Use an HTTPS primary source for market, competitive and dependency documentation reviews.
  Name the version or revision, record a timestamp with timezone and state how the finding affects
  the decision. Use a scoped `repomix:` identifier for a reviewed repository export.
- Record a single applicable domain in `review.domain`. Use the lowercase SHA-256 hex of the exact
  UTF-8 prompt for `requestSha256` and of the file bytes for each `files[].sha256`.
  The file paths must match `relevantPaths` and resolve inside the checkout.
- A review accepts up to 64 files of at most 16 MiB each. The CLI accepts a 2 MB receipt file.
  Findings expire after 30 days. Clock skew may be at most five minutes into the future.

## Generate one receipt from reviewed inputs

Use this example inside an ES module with the real reviewed fields and checkout-relative paths.
Use the same prompt file for the CLI input. Keep review files separate from the receipt output.

```js
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
export function receipt(promptFile, domain, finding, relevantPaths) {
  return {
    ...finding,
    relevantPaths,
    review: {
      domain,
      requestSha256: hash(readFileSync(promptFile)),
      files: relevantPaths.map(path => ({ path, sha256: hash(readFileSync(path)) })),
    },
  };
}
```

The finding supplies kind, source, sourceVersion, observedAt, summary and decisionImpact.
The reviewer is responsible for the source's authenticity, relevance and factual accuracy.
A hash verifies consistency with the supplied bytes. It cannot prove that research occurred.

## Verify before generating a cascade

- Inspect the returned evidence IDs and every required domain. Untagged research stays informational.
  The deprecated `verifiedDecisionDomains` and `architectAssignmentEvidence` inputs no longer unlock work.
- Use `--cascade` for a greenfield request after all reviews pass. Changed files, stale receipts,
  altered evidence or a missing assignment prevent generation. Refresh the affected reviews.
- Treat the resulting plan as proposed work. Approval, execution and deployment require separate evidence.

## Protect the original request

- Prefer standard input for private prompts. Keep JSON output and the in-memory cascade private.
  Both retain the original text for exact evidence binding. Avoid uploading these artifacts to logs.
- Briefs and generated proposal text mask recognized credentials and use a literal Markdown fence.
  Review the result before sharing. Pattern matching can miss unfamiliar formats and private data.
- Cite public URLs without embedded credentials, access tokens or signed query parameters.
  Use a stable documentation URL and describe the reviewed revision separately.
- Broker configuration must be a regular JSON file of at most 2 MB. Invalid configuration and
  manifest diagnostics omit parser excerpts. Keep credentials outside research queries.

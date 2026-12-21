# Keep exact evidence separate from shareable output

The library, JSON artifact and cascade retain the request to preserve review identity. Treat those as private data. Briefs and proposal text use screened copies. A literal fence contains embedded headings and backticks. It cannot prevent a model from following untrusted instructions.

## Section review

### bin/prompt-hydrator.ts

- Lines 1–39. Keep imports local and use [file URLs](https://nodejs.org/api/url.html) to resolve packaged resources independently of the caller's directory.
- Lines 40–139. Separate research state, approval and execution. [OpenSpec changes](https://github.com/Fission-AI/OpenSpec/blob/main/docs/concepts.md) describe proposed work and its acceptance criteria.
- Lines 140–236. Scope receipts to reviewed paths and record the observation time with [explicit timezone](https://www.rfc-editor.org/rfc/rfc3339). Supplied metadata cannot establish source truth.
- Lines 237–351. Keep inferred commitments and cross-project routing outside the original user request. Treat [retrieved material](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html) as untrusted.
- Lines 352–437. Link workflows, scenarios and trace records to proposed [specifications](https://github.com/Fission-AI/OpenSpec/blob/main/docs/concepts.md). A scheduled test still needs execution evidence.
- Lines 438–456. Preserve credential categories for [GitHub tokens](https://docs.github.com/en/code-security/secret-scanning/introduction/supported-secret-scanning-patterns), [Stripe keys](https://docs.stripe.com/keys) and [bearer values](https://www.rfc-editor.org/rfc/rfc6750). Restrict Basic recognition to authorization headers in prose.
- Lines 457–478. Review [workspace](https://www.notion.com/help/intro-to-workspaces), [permission](https://www.notion.com/help/sharing-and-permissions) and [database](https://www.notion.com/help/intro-to-databases) capabilities as reference-product hypotheses. Other product categories require their own research.
- Lines 479–514. Treat [export](https://www.notion.com/help/export-your-content), [account](https://www.notion.com/help/account-settings) and [billing](https://www.notion.com/help/billing) workflows as prompts for review. Availability may vary by role and plan.
- Lines 515–535. Mask derived text and bound [file reads](https://nodejs.org/api/fs.html). Preserve the original input separately for replay.
- Lines 536–585. Load instruction files and inspect [manifest dependency groups](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/). Reject malformed manifests without copying parser excerpts.
- Lines 586–628. Check [Wrangler configuration](https://developers.cloudflare.com/workers/wrangler/configuration/) and split [ripgrep output](https://github.com/BurntSushi/ripgrep/blob/master/GUIDE.md) at null bytes. Neither a name nor a file match demonstrates a working deployment.
- Lines 629–657. Treat executable [access checks](https://nodejs.org/api/fs.html) as discovery only. They cannot establish authentication or service health.
- Lines 658–709. Screen the reference before extracting a label. Recognize explicit requests to research the web without turning retrieved [instructions](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html) into user authority.
- Lines 710–810. Treat authority, technical, market and operational context as separate requirements. [MCP authorization](https://modelcontextprotocol.io/specification/latest/basic/authorization) remains outside the routing decision.
- Lines 811–835. Keep reference links such as [account settings](https://www.notion.com/help/account-settings) unverified until reviewed. Screen summaries before rendering.
- Lines 836–894. Validate [timestamps](https://www.rfc-editor.org/rfc/rfc3339) and [resolved paths](https://nodejs.org/api/path.html) separately. Match each file to the exact reviewed request.
- Lines 895–958. Reject credential-bearing [URL parameters](https://nodejs.org/api/url.html), including encoded key names. Preserve [insertion order](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map) when limiting evidence by domain.
- Lines 959–1004. Conventional [filesystem markers](https://nodejs.org/api/fs.html) are leads for inspection. An absent marker cannot prove missing product behavior.
- Lines 1005–1112. Keep coverage and assumption ledgers distinct from [verified requirements](https://github.com/Fission-AI/OpenSpec/blob/main/docs/concepts.md). Revisit inferred choices with the user when needed.
- Lines 1113–1160. Check shared package candidates against local mappings and [package declarations](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/). Availability still requires a separate check.
- Lines 1161–1254. Keep evidence identity stable for identical inputs. Preserve the [trust boundary](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html) between user requirements and external receipts.
- Lines 1255–1371. Distinguish proposed journeys, intended outcomes and [acceptance scenarios](https://github.com/Fission-AI/OpenSpec/blob/main/docs/concepts.md) from runtime proof.
- Lines 1372–1443. Exact reproduction text remains private. Use the filtered diagnostic field for [operator output](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 1444–1524. Routing and handoff describe work to schedule. Enforce [authorization](https://modelcontextprotocol.io/specification/latest/basic/authorization) at the provider boundary.
- Lines 1525–1656. Use [literal fences](https://spec.commonmark.org/0.31.2/#fenced-code-blocks) longer than embedded runs. Keep plain email addresses in the local brief and apply separate telemetry rules.
- Lines 1657–1720. Review actor and recovery cases against [sharing](https://www.notion.com/help/sharing-and-permissions) and [account settings](https://www.notion.com/help/account-settings) before treating a planned workflow as supported.
- Lines 1721–1820. Recompile the evidence before building [change artifacts](https://github.com/Fission-AI/OpenSpec/blob/main/docs/concepts.md). Keep the exact product goal in memory for review.
- Lines 1821–1868. Screen proposal text, isolate it with a [literal fence](https://spec.commonmark.org/0.31.2/#fenced-code-blocks) and preserve existing outputs through [exclusive creation](https://nodejs.org/api/fs.html).
- Lines 1869–1909. Limit configuration reads and omit malformed JSON from [diagnostics](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html). Preserve the existing authority validation.
- Lines 1910–1959. Preserve strict [UTF-8 decoding](https://nodejs.org/api/util.html) and suppress unknown argument values and unsupported format text.
- Lines 1960–2025. Keep broker research explicit and [trace metadata filtered](https://langfuse.com/docs/observability/features/masking). Full JSON remains private.

### bin/lib/telemetry-privacy.ts

- Lines 1–21. Share credential filtering between diagnostics and telemetry. Include [secret API key forms](https://docs.stripe.com/keys) and query assignments.
- Lines 22–61. Keep email, authorization and nested payload filtering on the [telemetry path](https://langfuse.com/docs/observability/features/masking). Preserve depth and cycle handling.

### tests/hydrator-contract.test.ts

- Lines 1–44. Verify explicit research routing and literal [Markdown boundaries](https://spec.commonmark.org/0.31.2/#fenced-code-blocks).
- Lines 45–119. Exercise absent checkout, dependency overrides, CLI duplication and preview behavior with isolated [subprocesses](https://nodejs.org/api/child_process.html).
- Lines 120–169. Preserve the private request, check the proposal fence and retain [filesystem safeguards](https://nodejs.org/api/fs.html) on replay.
- Lines 170–194. Check embedded newlines and invalid input using [fatal decoding](https://nodejs.org/api/util.html).
- Lines 195–230. Assert synthetic credentials disappear and encoded [query names](https://nodejs.org/api/url.html) cannot enter citations.
- Lines 231–261. Inspect both [CLI entrypoints](https://nodejs.org/api/child_process.html) for parser disclosure. Check ordinary prose and exact manifest errors.

### reference/hydration-evidence.md

- Lines 1–22. Explain receipt scope, [timestamp format](https://www.rfc-editor.org/rfc/rfc3339) and review responsibilities.
- Lines 23–49. Keep prompt and file bytes consistent via [binary reads](https://nodejs.org/api/fs.html). Reviewers establish factual relevance.
- Lines 50–68. Separate private artifacts and shareable outputs. [Logging guidance](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) motivates excluding secrets from diagnostics.

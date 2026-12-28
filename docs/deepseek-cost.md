# DeepSeek routing and cost estimates

[Issue 6](https://github.com/heymegabyte/agent-skills/issues/6) sets a 40% savings goal for internal agent work. Evaluate that goal against the same workload and quality requirements across runs.

## What shipped

| Component | Local evidence | External dependency |
| --- | --- | --- |
| Model selection | `agent-coverage` and `resolve` read agent files | The selected provider must support the routed model |
| Prefix warmup | A timestamp records the last successful HTTP attempt | Cache reuse depends on the actual request prefix and provider retention |
| Effort selection | `bin/effort-escalator.py classify` returns a suggested level | Provider support for each requested variant varies |

## 1. Agent-level routing

Use Python 3 and PyYAML 6 as described in the [installation guide](../README.md). The router reads the leading YAML header of each visible `agents/*.md` entry. Quoted and plain aliases have identical meaning. The visual exclusion checks the selected filename, resolved sibling and declared name before mapping native aliases.

| Target | Profile model | DeepSeek ID | Required filenames without extension |
| --- | --- | --- | --- |
| Pro | `opus` | `deepseek-v4-pro` | architect, security-reviewer, completeness-checker |
| Flash | `sonnet` or `haiku` | `deepseek-flash` | test-writer, code-simplifier, changelog-generator, content-writer |
| Frontier | Native model alias | Excluded | visual-qa |

- `bash bin/deepseek-routing.sh agent-coverage --json` reports missing targets, wrong tiers and the fraction of profiles routed to Flash. Malformed extra profiles appear in `invalid`.
- Coverage exits 1 on drift. `resolve` exits 2 for missing or unsupported models. Both need the shared profile loader.
- The `frontier` bucket validates the native alias of the required visual profile. The Flash fraction counts eligible filenames over all visible filenames.
- `resolve visual-qa` and explicit visual selections with `run` exit 2 before warmup or provider launch. Use the [provider policy](../rules/agent-provider-policy.md) for image review.
- Classify the task before routing. The helper checks selected profiles and cannot infer visual work from arbitrary prompt text.
- The reviewed snapshot has 37 Sonnet, 10 Haiku and 8 Opus entries. The 46 Flash entries among 55 filenames include aliases. Compute the actual call share from workload data separately.
- The npm package omits six symlinks, yielding 41 Flash entries among 49 files in this snapshot. Missing aliases resolve to the canonical sibling from the [agent library](../_router.md#agent-library). Broken or misdirected aliases still fail.
- See [routing policy](../rules/model-routing.md) for assignment decisions and [DeepSeek model IDs](https://api-docs.deepseek.com/api/create-chat-completion) for the provider interface.

## 2. Cache pre-warming

- `warm` sends a prefix and a short request with an output limit of one token by default. This operation uses a provider account and may incur charges.
- `run` can use an agent header as a candidate prefix before launching OpenCode. OpenCode may serialize a different system prompt.
- The local stamp expires after 1,800 seconds by default. A successful HTTP response establishes neither cache retention nor a subsequent hit.
- The wrapper reports prompt and hit tokens. Compare observed hit tokens against prompt tokens on subsequent requests using the [provider caching guide](https://api-docs.deepseek.com/guides/kv_cache).
- The [November 2026 snapshot](deepseek-prices.json) records historical gateway observations of 2,432 hits among 2,629 Flash tokens and 2,654 Pro tokens. Direct warmup behavior remains unverified.

## 3. Effort escalator

- Inspect a local suggestion with `python3 bin/effort-escalator.py classify "rename a variable"`. The classifier recognizes implementation, high-risk and routine task keywords.
- The `hook` adapter reads JSON from standard input. Installing the script alone does not register a native client hook.
- The routing wrapper prefers an explicit effort, then the classifier, then `medium`. It passes the label through `--variant`. Check [OpenCode models](https://opencode.ai/docs/models/) for supported variants.

## 4. Fixed-workload cost model

### Inputs

- The [price snapshot](deepseek-prices.json) dated 2026-11-18 assumes equal tier rates of $0.28 per million input tokens and $0.42 per million output tokens. Cached input costs $0.028 per million under that snapshot.
- The [model](../bin/deepseek-cost-model.py) uses ten agents across 246 calls, with 26 calls assigned to Pro. The historical scenario includes 30 simulated visual calls on Flash. Exclude that assumption from current budgets and measure frontier review separately.
- The baseline uses uncached input and unscaled output. The alternative applies the assumed cache-hit fraction to system tokens and scales Pro output independently.
- A historical truncated sample yielded 600 Pro tokens and 85, 52 and 52 Flash tokens. The ratios 7.1 and 11.5 are sensitivity assumptions. They do not establish cost per completed task.

### Results

| Cache-hit assumption | Pro output multiplier | Baseline | Alternative | Modeled savings |
| ---: | ---: | ---: | ---: | ---: |
| 0% | 1.0 | $0.51 | $0.51 | 0.00% |
| 91.6% | 1.0 | $0.51 | $0.18 | 64.66% |
| 91.6% | 7.1 | $0.51 | $0.28 | 44.21% |
| 91.6% | 11.5 | $0.51 | $0.36 | 29.47% |

The model caps the cache-hit assumption at 95%. Its percentages use costs before rounding to cents. The 7.1 scenario clears the target under these assumptions. The 11.5 scenario falls short. Separate warmup requests, retries and incomplete answers can add cost.

### Reproduce locally

```sh
python3 bin/deepseek-cost-model.py --prices docs/deepseek-prices.json --cache-hit 0 --pro-output-multiplier 1 --json
for multiplier in 1 7.1 11.5; do
  python3 bin/deepseek-cost-model.py --prices docs/deepseek-prices.json --cache-hit 0.916 --pro-output-multiplier "$multiplier" --json
done
```

## Verification

```sh
bash bin/deepseek-routing.sh agent-coverage
bash bin/deepseek-routing.sh resolve test-writer
node --test tests/agent-coverage.test.mjs
shellcheck -x -S warning bin/deepseek-routing.sh
```

## Remaining

Refresh the rate snapshot and compare completed tasks with representative prompts before using any estimate for budget decisions. Record actual cache reuse, retries, model versions and output quality alongside billed usage.

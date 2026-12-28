# Cost estimates and exact verdicts

## Decisions

- A 39.999% estimate previously passed a 40% goal after rounding. Parse decimal inputs exactly and keep the savings ratio rational until the verdict is known. Use `meets_target` for automation. Dollar amounts in JSON retain sub-cent values.
- The published workload remains a fixed comparison of 246 calls. Routing, price and cache observations belong to the dated fixture. The public provider schedule cannot establish historical gateway costs.
- Supply six nonnegative numeric rates. The historical defaults are a 90% cache discount and a neutral Pro multiplier. Prefix reuse is capped at 95%. Invalid fractions outside zero to one fail explicitly.
- Workloads require a nonempty array of rows with exactly four keys. Use simple agent slugs, positive calls and nonnegative integer system and output token counts up to 2^63 minus one. For numeric assumptions use at most 100 significant digits and adjusted decimal exponents from −30 to 30.
- A zero total baseline cannot define percentage savings. Individual zero baselines have a null percentage delta. Metadata keys in price files start with an underscore.
- Write Markdown to a separate file via atomic replacement. Existing symlink outputs and input aliases are rejected. JSON is available on stdout.
- Confidence is 0.98 for arithmetic on validated inputs. The historical same-rate and scaled-output scenarios do not measure current spend or answer quality. No live credentials or paid requests were used.

## Section review

### bin/deepseek-cost-model.py

- Lines 1–23. Describe the historical scenario and separate its rates from the public provider table. [api-docs.deepseek.com](https://api-docs.deepseek.com/quick_start/pricing).
- Lines 24–42. Keep calls, system tokens and output counts fixed for comparisons. [api-docs.deepseek.com](https://api-docs.deepseek.com/api/create-chat-completion).
- Lines 43–54. Preserve decimal text and reject nonfinite or out-of-range estimates before conversion. [docs.python.org](https://docs.python.org/3/library/decimal.html).
- Lines 55–83. Validate direct and JSON construction consistently and freeze the rate object. [docs.python.org](https://docs.python.org/3/library/dataclasses.html).
- Lines 84–87. Keep tier assignments local to this historical workload. [docs.litellm.ai](https://docs.litellm.ai/docs/proxy/model_management).
- Lines 88–101. Constrain table labels and require complete integer token counts. [github.github.com](https://github.github.com/gfm/).
- Lines 102–115. Apply the effective hit fraction only to system input. [api-docs.deepseek.com](https://api-docs.deepseek.com/guides/kv_cache).
- Lines 116–134. Scale Pro output separately and preserve per-agent breakdowns. [api-docs.deepseek.com](https://api-docs.deepseek.com/guides/reasoning_model).
- Lines 135–152. Compare exact savings with the goal before formatting percentages. [docs.python.org](https://docs.python.org/3/library/fractions.html).
- Lines 153–156. Retain visible sub-cent amounts for small estimates. [docs.python.org](https://docs.python.org/3/tutorial/floatingpoint.html).
- Lines 157–181. Report requested and effective assumptions and reuse the computed verdict. [github.github.com](https://github.github.com/gfm/).
- Lines 182–199. Reject duplicate fields and nonstandard numeric constants. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 200–208. Protect input aliases and stage Markdown beside the destination. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 209–222. Make output modes mutually exclusive and expose price and cache defaults. [docs.python.org](https://docs.python.org/3/library/argparse.html).
- Lines 223–244. Write the selected output and return a distinct status for invalid data or failed publication. [docs.python.org](https://docs.python.org/3/library/os.html).

### control-plane/tests/test_deepseek_cost_model.py

- Lines 1–31. Load the offline module with its dataclass namespace and historical rate fixture. [docs.python.org](https://docs.python.org/3/library/dataclasses.html).
- Lines 32–44. Isolate multiplier effects from per-token prices. [docs.litellm.ai](https://docs.litellm.ai/docs/proxy/cost_tracking).
- Lines 45–58. Check a flat-price baseline for this snapshot alone. [api-docs.deepseek.com](https://api-docs.deepseek.com/quick_start/pricing).
- Lines 59–67. Compare warm and cold estimates with neutral output scaling. [api-docs.deepseek.com](https://api-docs.deepseek.com/guides/kv_cache).
- Lines 68–86. Exercise the truncated output scenario without treating it as completed work. [api-docs.deepseek.com](https://api-docs.deepseek.com/api/create-chat-completion).
- Lines 87–93. Keep fixed tier membership independent of provider changes. [docs.litellm.ai](https://docs.litellm.ai/docs/proxy/model_management).
- Lines 94–106. Check cache monotonicity and the local cap. [api-docs.deepseek.com](https://api-docs.deepseek.com/guides/kv_cache).
- Lines 107–127. Reject missing rates and distinguish target misses from invocation errors. [docs.python.org](https://docs.python.org/3/library/argparse.html).
- Lines 128–136. Bound CLI fixtures and capture output streams. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 137–154. Exercise exact, above and below boundary behavior across formats. [docs.python.org](https://docs.python.org/3/library/fractions.html).
- Lines 155–173. Reject invalid rates, mistyped fields and multipliers. [docs.pytest.org](https://docs.pytest.org/en/stable/how-to/parametrize.html).
- Lines 174–194. Exercise invalid counts, missing fields and unsafe table labels. [docs.pytest.org](https://docs.pytest.org/en/stable/how-to/parametrize.html).
- Lines 195–216. Preserve prior output when flags are inconsistent or invalid. [docs.pytest.org](https://docs.pytest.org/en/stable/how-to/tmp_path.html).
- Lines 217–225. Verify JSON errors stay out of success output. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 226–241. Protect aliases and check successful output replacement. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 242–253. Reproduce all four historical scenarios with the original 246 calls. [docs.pytest.org](https://docs.pytest.org/en/stable/how-to/parametrize.html).
- Lines 254–261. Reject an otherwise valid duplicate rate. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 262–272. Expose the default discount and refuse undefined baseline ratios. [api-docs.deepseek.com](https://api-docs.deepseek.com/quick_start/pricing).
- Lines 273–283. Distinguish nearly identical targets after applying the hit cap. [docs.python.org](https://docs.python.org/3/library/decimal.html).

### docs/deepseek-prices.json

- Lines 1–5. Identify the source endpoint and snapshot date without inferring current routes. [docs.litellm.ai](https://docs.litellm.ai/docs/proxy/model_management).
- Lines 6–11. Cross-check per-token source values against the per-million rates. [docs.litellm.ai](https://docs.litellm.ai/docs/proxy/cost_tracking).
- Lines 12–12. Limit equal-rate conclusions to the dated snapshot. [api-docs.deepseek.com](https://api-docs.deepseek.com/quick_start/pricing).
- Lines 13–14. Describe truncated responses and the sample ratio without inferring completed work. [api-docs.deepseek.com](https://api-docs.deepseek.com/api/create-chat-completion).
- Lines 15–16. Separate observed cache reuse from assumptions for future prompts. [api-docs.deepseek.com](https://api-docs.deepseek.com/guides/kv_cache).
- Lines 17–22. Preserve the six historical gateway rates in USD per million tokens. [docs.litellm.ai](https://docs.litellm.ai/docs/proxy/cost_tracking).
- Lines 23–25. Preserve the snapshot discount and scenario multiplier. [api-docs.deepseek.com](https://api-docs.deepseek.com/guides/reasoning_model).

### docs/deepseek-prices.example.json

- Lines 1–2. Label the example as illustrative. [api-docs.deepseek.com](https://api-docs.deepseek.com/quick_start/pricing).
- Lines 3–8. Use the same units and field names for all tiers. [docs.litellm.ai](https://docs.litellm.ai/docs/proxy/cost_tracking).
- Lines 9–11. Show the discount fraction and neutral scaling explicitly. [api-docs.deepseek.com](https://api-docs.deepseek.com/guides/kv_cache).

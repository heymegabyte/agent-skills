# Qualify RTK OSS 1.3.0

The fleet pins RTK OSS 1.2.1. Upstream 1.3.0 adds recall accounting by invocation and changes Git output handling, Gemini trust handling, and rewrite permission decisions. Qualifying the release could improve recall coverage and preserve diagnostics in the affected cases. [Upstream release](https://github.com/rtk-ai/rtk/releases/tag/v1.3.0)

The Codex integrator owns this change. Review priority is high because the release changes command permission handling. Promotion depends on audited OSS artifact provenance, the pinned release contract, and live authorization and output parity on representative approved profiles.

## Acceptance

- Verify source revision, release artifact digests, and OSS flavor for each supported platform. Exercise staged upgrade and rollback without losing the prior verified binary or changing unrelated settings.
- Run the existing CLI and adapter contracts on macOS and Linux. Exercise the changed Git, rewrite permission, and recall behaviors with scoped fixtures. Compare recall counters with observed invocations before consuming them in fleet metrics.
- Repeat live allow, ask, deny, exact-output, and recovery canaries on the affected profile types before promoting the pin.

The first isolated macOS arm64 check verified SHA-256 `a6c8188d84e0f412418748febb2fe9ae819bf79974d7822384b072a7f9de10fc`. The existing CLI contract passed with its expected version changed in memory to 1.3.0. It covered rewrite outcomes, exact-output preservation, recall, isolated accounting, and interruption. The fleet pin remains at 1.2.1 pending the remaining gates.

## Ubuntu x86_64 comparison

At repository revision `7c904b3f`, both isolated Linux OSS archives matched their published SHA-256 digests. The current pin passed all 25 contract checks. The 1.3.0 candidate passed 24 of 25, with 28 of 30 lanes producing recoverable presentations in the parallel recovery fixture. Three focused repeats with sanitized degradation diagnostics verified 26, 27, and 27 lanes. Each unverified lane hit the adapter's existing three-second filter timeout and fell back to raw output. All runs created 30 distinct stores. The aggregate isolation assertion also fails when a neighboring lane lacks a reference, so this result provides no evidence of a cross-run read.

Keep the current pin while isolating the source of timeouts under eight concurrent filters. Before promotion, require repeated 30-of-30 recovery at the same concurrency and the existing timeout, followed by live profile canaries.

A follow-up Ubuntu experiment kept the eight-way concurrency and three-second timeout fixed. Both versions completed 30 of 30 direct filter calls with fresh shared and per-lane databases under an isolated home. Under the inherited home, 1.3.0 still failed the parallel recovery check in three full contract runs with a fresh `RTK_DB_PATH` each time. Direct probes with the same fresh-database configuration completed 26 of 30 with the inherited environment and 26 of 30 with only `XDG_CONFIG_HOME` redirected. Redirecting `HOME`, `XDG_DATA_HOME`, or `XDG_CACHE_HOME` individually each restored 30 of 30 for the tested batch. These results localize the problem to inherited host state or its interaction with the candidate. They leave the precise cause and live-profile compatibility open.

A temporary syscall trace of synthetic filter calls showed the slow candidates repeatedly accessing the default RTK data store and sleeping in roughly 100 ms increments. The slowest traced process completed in 5.1 seconds. A separate paired recovery probe held the fresh tracking database, eight-way concurrency, and three-second timeout constant. The inherited recall store yielded 29 of 30 recoveries with one filter timeout. Three batches with only `RTK_RECALL_DB` pointed to a fresh run-local store each verified 30 of 30 recoveries and all cross-run rejection checks. Upstream selects a separate recall database through that environment variable. This establishes the recall-store dependency on the tested host. Promotion still requires compatibility with existing recall history and proof that any store routing preserves recall for model-issued commands. [Upstream recall database selection](https://github.com/rtk-ai/rtk/blob/v1.3.0/src/core/retriever.rs#L160-L172)

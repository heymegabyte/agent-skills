# Qualify RTK OSS 1.3.0

The fleet pins RTK OSS 1.2.1. Upstream 1.3.0 adds recall accounting by invocation and changes Git output handling, Gemini trust handling, and rewrite permission decisions. Qualifying the release could improve recall coverage and preserve diagnostics in the affected cases. [Upstream release](https://github.com/rtk-ai/rtk/releases/tag/v1.3.0)

The Codex integrator owns this change. Review priority is high because the release changes command permission handling. Promotion depends on audited OSS artifact provenance, the pinned release contract, and live authorization and output parity on representative approved profiles.

## Acceptance

- Verify source revision, release artifact digests, and OSS flavor for each supported platform. Exercise staged upgrade and rollback without losing the prior verified binary or changing unrelated settings.
- Run the existing CLI and adapter contracts on macOS and Linux. Exercise the changed Git, rewrite permission, and recall behaviors with scoped fixtures. Compare recall counters with observed invocations before consuming them in fleet metrics.
- Repeat live allow, ask, deny, exact-output, and recovery canaries on the affected profile types before promoting the pin.

The first isolated macOS arm64 check verified SHA-256 `a6c8188d84e0f412418748febb2fe9ae819bf79974d7822384b072a7f9de10fc`. The existing CLI contract passed with its expected version changed in memory to 1.3.0. It covered rewrite outcomes, exact-output preservation, recall, isolated accounting, and interruption. The fleet pin remains at 1.2.1 pending the remaining gates.

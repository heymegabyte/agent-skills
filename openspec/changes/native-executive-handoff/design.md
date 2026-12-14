# Compatibility boundary

- At swarml.ink 2a07b525, scripts/lib/remote-converge-paperclip-recs.mjs consumes stdout as JSON.
  A truthy ok and populated turns or reply body allow it to post or stream a completion.
- Preserve the existing editorial fallthrough contract, surface and issue correlation. Use
  [module entry detection](https://nodejs.org/api/esm.html), a fresh [trace identifier](https://nodejs.org/api/crypto.html)
  and a monotonic [duration](https://nodejs.org/api/perf_hooks.html). Do not store a prompt preview.
- The host owns [issue transitions](https://docs.paperclip.ing/api/issues),
  [agent identities](https://docs.paperclip.ing/api/agents), [cost reporting](https://docs.paperclip.ing/api/costs)
  and [approval](https://docs.paperclip.ing/api/approvals). A keyword match proves none of these.
- Run [CLI fixtures](https://nodejs.org/api/child_process.html) using the four observed surface values.
  Verify the [process status](https://nodejs.org/api/process.html), single receipt and caller predicates.
  A successful classification gives no evidence of downstream execution.

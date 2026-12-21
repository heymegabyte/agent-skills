## Scope

- Preserve the default destination, flattened keys, Markdown selection and opt-in apply flag. Allow absent optional roots for partial catalogs.
- Use a trusted, stable checkout. Reject links below the selected root, incomplete numbered categories and collisions before sending anything.
- Hold a bounded snapshot in memory. The local batch budget is 64 MiB. AI Search accepts Markdown up to 10 MiB and filenames up to 128 characters.
- Require a matching item with an accepted status. Stop on uncertainty, report the confirmed count and avoid automatic retries.
- An accepted upload may still be queued. Check indexing separately. Reconcile a partial batch against built-in storage before rerunning.
- Use synthetic credentials and an intercepted transport for apply tests. Never print provider bodies or tokens.

## References

- [Cloudflare uploads](https://developers.cloudflare.com/api/ai-search/items/methods/upload/)
- [Document limits](https://developers.cloudflare.com/ai-search/configuration/data-source/)

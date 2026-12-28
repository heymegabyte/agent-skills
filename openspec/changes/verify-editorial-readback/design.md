# Owner-bound editorial readback

- The active agent-skills policy routes requests to [native issues](https://docs.paperclip.ing/api/issues).
  Obtain the [approval](https://docs.paperclip.ing/api/approvals) and release receipt from the responsible project.
- At Swarmlink revision 2a07b525, scripts/lib/estate-blog-publisher-contract.ts expects metadata, topics
  and a synchronous builder. Its bulk caller consumes every returned document, including unreviewed drafts.
  Preserve the contract through an owner-supplied module. Do not silently return a draft as a release.
- Compare independent host, repository, slug, release issue, revision and document
  [SHA-256](https://nodejs.org/api/crypto.html) values before exposing the stored document and Plate blocks.
  The project adapter owns authoritative data retrieval. Matching bytes alone cannot establish authorization.
- Keep [entry detection](https://nodejs.org/api/esm.html) and [exit status](https://nodejs.org/api/process.html)
  independent of optional rendering modules. Defer [module resolution](https://nodejs.org/api/modules.html)
  until rendering. Validate [physical repository paths](https://nodejs.org/api/fs.html) before reading metadata.
- [First-hand evidence](https://developers.google.com/search/docs/fundamentals/creating-helpful-content),
  [publication dates](https://developers.google.com/search/docs/appearance/structured-data/article) and
  [canonical URLs](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls)
  must describe actual work. Reconcile before [retry](https://www.rfc-editor.org/rfc/rfc9110#section-9.2.2).
- The adapter performs no publication or network access. Live site readback remains a separate release step.
- Validate [Plate element and text children](https://docs.slatejs.org/concepts/02-nodes) and
  [URL origins](https://nodejs.org/api/url.html) before readback. Render only trusted, owner-reviewed markup.
- Use the supplied [chart description](https://www.w3.org/WAI/tutorials/images/complex/) and data.
  Never infer a benchmark from a figure identifier. Read-only previews disable editing controls.

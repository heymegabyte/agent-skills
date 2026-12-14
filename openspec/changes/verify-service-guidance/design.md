# Correct provider guidance without live transactions

The source catalog combined local creative preferences with unsupported account handling and confused provider limits with planning targets. The corrections preserve local decisions, require checked input and use provider-supported interfaces.

## Section research

### rules/google-maps-panels.md

- Lines 1–20. Route only approved public places and retain a readable location. [spec](https://agentskills.io/specification), [maps](https://developers.google.com/maps/documentation/urls/get-started), [title](https://www.w3.org/WAI/WCAG22/Techniques/html/H64).
- Lines 21–34. Encode the destination once. Omit the origin, reject blanks and handle long URLs. [maps](https://developers.google.com/maps/documentation/urls/get-started), [url](https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams).
- Lines 35–43. Require explicit embed permission, a descriptive title, visible controls and the correct response policy. [share](https://support.google.com/maps/answer/144361), [embed](https://developers.google.com/maps/documentation/embed/embedding-map), [title](https://www.w3.org/WAI/WCAG22/Techniques/html/H64), [headers](https://developers.cloudflare.com/workers/static-assets/headers/), [csp](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-src).

### rules/neon-database-conservation.md

- Lines 1–18. Use the actual hierarchy and distinguish the compute from the database. [project](https://neon.com/docs/manage/projects), [db](https://neon.com/docs/manage/databases).
- Lines 19–26. Keep local headroom separate from the provider limit. Review region, isolation and branch contents. [region](https://neon.com/docs/introduction/regions), [db](https://neon.com/docs/manage/databases), [branch](https://neon.com/docs/introduction/branching).
- Lines 27–33. Check database ownership, transaction constraints and recovery impact. [pg](https://www.postgresql.org/docs/current/sql-createdatabase.html), [dbapi](https://api-docs.neon.tech/reference/createprojectbranchdatabase), [branch](https://neon.com/docs/introduction/branching).
- Lines 34–38. The local example is historical evidence. Recheck current capacity before reuse. [project](https://neon.com/docs/manage/projects), [db](https://neon.com/docs/manage/databases).

### rules/oauth-client-provisioning.md

- Lines 1–30. Bind callback paths to the configured origin. Treat the local example as an illustration until verified. [better](https://www.better-auth.com/docs/authentication/google), [gh](https://www.better-auth.com/docs/authentication/github), [google](https://developers.google.com/identity/protocols/oauth2/web-server).
- Lines 31–44. Use approved Google Auth Platform and GitHub interfaces for the correct product owner. [google](https://developers.google.com/identity/protocols/oauth2/web-server), [iam](https://cloud.google.com/iam/docs/reference/rest/v1/projects.locations.oauthClients), [github](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app), [release](https://developers.google.com/identity/protocols/oauth2/production-readiness/overview).
- Lines 45–68. Keep local operator and broker boundaries. Reconcile provider results before resubmission. [release](https://developers.google.com/identity/protocols/oauth2/production-readiness/overview), [version](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/), [retry](https://developer.mozilla.org/en-US/docs/Glossary/Idempotent).
- Lines 69–85. Verify failure, cancellation, retry and release state with isolated test accounts. Exclude private details from evidence. [google](https://developers.google.com/identity/protocols/oauth2/web-server), [better](https://www.better-auth.com/docs/authentication/google), [gh](https://www.better-auth.com/docs/authentication/github), [version](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/).

### rules/suno-song-generation.md

- Lines 1–20. Describe the creative task separately from live generation. [lyrics](https://help.suno.com/en/articles/2415873), [create](https://help.suno.com/en/articles/3726721).
- Lines 21–27. Remove credential collection and private account data. Keep publication permission, plan eligibility and link visibility separate. [terms](https://suno.com/terms), [rights](https://help.suno.com/en/articles/9601665-what-rights-do-i-have-with-a-paid-subscription), [visibility](https://help.suno.com/en/articles/2565761).
- Lines 28–46. Rank valid play and share counts using safe integer arithmetic and deterministic ties. The weighting is local policy. [integer](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger), [sort](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort).
- Lines 47–51. Use authorized source material and label fallback inputs. [lyrics](https://help.suno.com/en/articles/2415873), [terms](https://suno.com/terms).
- Lines 52–59. Use the local creative brief to write original lyrics and style notes. [lyrics](https://help.suno.com/en/articles/2415873), [create](https://help.suno.com/en/articles/3726721).
- Lines 60–66. Check the submission before retrying, keep second-take preference and verify supported downloads independently. [retry](https://developer.mozilla.org/en-US/docs/Glossary/Idempotent), [download](https://help.suno.com/en/articles/13876865), [files](https://help.suno.com/en/articles/13926081), [rights](https://help.suno.com/en/articles/9601665-what-rights-do-i-have-with-a-paid-subscription).

### tests/service-guidance.test.mjs

- Lines 1–11. Run the exact examples from the distributed Markdown. [test](https://nodejs.org/docs/latest-v24.x/api/test.html), [npm](https://docs.npmjs.com/cli/v11/commands/npm-pack).
- Lines 12–25. Test consent, blank values, punctuation and encoded length. [maps](https://developers.google.com/maps/documentation/urls/get-started), [url](https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams).
- Lines 26–33. Keep database hierarchy and capacity distinct. [db](https://neon.com/docs/manage/databases), [branch](https://neon.com/docs/introduction/branching).
- Lines 34–42. Check provider release failure guidance and evidence limits. [google](https://developers.google.com/identity/protocols/oauth2/web-server), [better](https://www.better-auth.com/docs/authentication/google).
- Lines 43–55. Exercise ties, invalid inputs, bounds and overflow. [integer](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger), [sort](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort).
- Lines 56–64. Reject reintroduced account data requests and missing download checks. [terms](https://suno.com/terms), [rights](https://help.suno.com/en/articles/9601665-what-rights-do-i-have-with-a-paid-subscription), [download](https://help.suno.com/en/articles/13876865).

### bin/check-package-closure.mjs

- Lines 91–110. Compare all seventeen reviewed sources and both planning references with the tarball. [npm](https://docs.npmjs.com/cli/v11/commands/npm-pack), [distribution](https://docs.npmjs.com/cli/v11/configuring-npm/package-json).

### package.json

- Lines 61–61. Exercise all four suites in the catalog. [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 141–142. Publish the conference and delivery references. [distribution](https://docs.npmjs.com/cli/v11/configuring-npm/package-json), [npm](https://docs.npmjs.com/cli/v11/commands/npm-pack).

## External boundary

The tests cover documentation, URL construction and ranking. They do not establish live provider configuration, legal rights, a valid account session or an available quota.

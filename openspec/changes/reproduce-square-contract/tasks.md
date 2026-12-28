# Checks

- [x] Match the source and verify deterministic regeneration.
- [x] Validate required bodies, query fields, header application, model documentation and nullable types.
- [x] Run offline client tests, archive validation and repository checks.

The baseline failed on missing nullable fields. A different Square release failed the digest check.
The pinned replay matched both files and all 328 route entries. It checked 1,455 schemas,
1,097 descriptions, 4,606 fields, 2,515 nullable flags, 161 required bodies and four required queries.
All 1,624 public aliases remained in order. Six forge tests and 23 catalog tests passed.
The package archive contained 654 required files. No remote API calls or payments were made.

The initial guide comparison incorrectly assumed OpenAPI object iteration followed the generator's
method order. Match by unique operation ID and verify each verb and path independently. The pinned
replay now passes with the original upstream order. Duplicate, missing and changed routes fail.

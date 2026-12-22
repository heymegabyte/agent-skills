## Report admission

Use the existing Python runtime to decode UTF-8 and inspect every object before duplicate fields collapse.
[JSON interoperability guidance](https://www.rfc-editor.org/rfc/rfc8259#section-4) describes inconsistent handling of repeated names.
The [Python decoder](https://docs.python.org/3/library/json.html) supports checking decoded pairs at every depth.

Require exact integer counts because the producer emits integer counts. Reject booleans even though Python treats them as integers.
Keep failure diagnostics independent of the report payload. Compare all five row identities and both checkout paths.
Only the two local scanners may skip. Their independent action outcomes remain mandatory.

## Verification

Run the actual report step against a temporary repository with synthetic output and a controlled producer exit.
Verify failure on conflicting fields in either order and on fractional counts, plus successful complete and permitted skip cases.

# Private release verification

The main workflow runs the catalog tests, prints a manifest digest and scans the exact private bundle inputs. The client manifest defines 58 skills. The private store additionally includes the Devin guide and the prefixed nested OpenClaw variant. Unclassified roots stop publication. The offline packager resolves linked text inside each archive and converts imported code examples into inert text. Supporting documents inside the skill keep their original names.

A successful main workflow is approval. Installation of the trusted publisher code on the delivery host and a verified hosted inventory are independent events.

## Upgrade the publisher

1. Keep the previous installed publisher and last verified archives available. Verify a successful push run of the exact skills workflow in the intended repository on the current main revision. Save its immutable run ID and the single `Skill publication manifest SHA256` line from the validation step. Recheck branch currency before applying. Do not read the accepted digest from the candidate checkout.
2. Review the publisher separately and install the reviewed file outside the checkout. Run it with Python isolated mode from the data-only checkout. It uses the Git index for membership and files on disk for contents. Confirm a clean checkout and the expected revision. The digest covers the installed publisher, generated ZIP bytes and every member. Compare the new calculation to the approved run.
3. **Upgrade the launcher before switching publisher versions.** In the trusted private process, pass the verified digest as `APPROVED_SKILL_MANIFEST` to the existing `apply` invocation. A missing or mismatched digest stops uploads. The skills-only credential stays in the existing secret manager. The workflow and checkout must never receive it. Never enable anonymous discovery. Run `check` and `manifest` without a credential.
4. `inventory` reads the authenticated list and individual objects and counts verified instruction bodies only where returned. Incomplete pagination, duplicate identities and changed content stop reconciliation. The publisher keeps every previous revision. Retire nothing until independent checks and an approved rollback window have passed. Switch consumers back to the previous verified IDs if necessary.
5. Compare the protected revision receipt to the current approved SHA after each poll. Alert if stale for two polling cycles. Check a failed or interrupted launch by reading back before retrying. If the deployment supports independent archive export, place each download under its title without the organization prefix, with a .zip suffix. Run the installed publisher as shown below. This compares the receipt, manifest and every member even when the download was recompressed.

```sh
python3 -I "$TRUSTED_PUBLISHER" verify "$APPROVED_REVISION" "$PRIVATE_RECEIPT" "$APPROVED_SKILL_MANIFEST" "$INDEPENDENT_DOWNLOADS"
```

Never substitute local build outputs for remote downloads. If the installed proxy only exposes metadata, record archive integrity as unknown. Test actual execution against a known reference on a client with the appropriate key. The private store, the Composio organization library and the client marketplace are separate distribution channels.

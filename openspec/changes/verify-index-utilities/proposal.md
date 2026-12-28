## Why

The quick linter applies fixes to working files and drops diagnostics. The secret scanner word-splits filenames, may attempt an install and can exit successfully after a finding. A staged snapshot can differ from the files both tools read.

## What Changes

- Read changed regular blobs by Git object ID and pass staged content to the correct tool without editing either tree.
- Run only installed tools. Disable credential verification and suppress raw scanner output.
- Distinguish a clean result, findings and an incomplete check. Cover unrelated working edits, spaces, leading dashes and deleted files.

## Impact

The two existing commands keep their names. They require Python 3 and the applicable local tools. No provider access is required.

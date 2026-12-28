# Verified consumer behavior

- The old probe reported success with no installation. The old verifier also accepted valid metadata and an unavailable archive. The new test reproduced both conditions.
- The local verifier installed a 407-byte archive into a fresh offline consumer and observed the imported package behavior. It rejected a missing or mismatched archive, wrong package identity, source version mismatch, inconsistent lock root and an exit-zero consumer returning empty JSON.
- The 14 release and durability tests passed with the external repository supplied. The archived durability result remained byte-equivalent after resolving the moved change directory.
- npm 11 failed to install the historical Nexus lock with default peer resolution. A project-local [legacy peer setting](https://docs.npmjs.com/cli/v11/commands/npm-ci/) restored the exact graph. A second offline installation verified SDK 1.0.4 and preserved lock SHA-256 `1665bd808ebe4c5502c1634ea99e6529df0b3b5cf7de344bf58179f1041dee4a`. This result is specific to the pinned graph.

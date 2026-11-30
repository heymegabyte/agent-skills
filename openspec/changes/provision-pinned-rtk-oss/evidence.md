# Verification

On macOS arm64, an isolated prefix installed the official archive offline and returned `rtk 1.2.1`. A repeat install preserved the binary inode. A corrupt cached archive was rejected and the existing binary still executed. Deactivation removed the managed symlink. An unmanaged executable at the same path was preserved. Linux bootstrap passed `bash -n`. No remote bootstrap or active harness profile was exercised.

The approved OpenCode launcher reached both LiteLLM model routes but each readiness request failed with a server error. References were `err_8fc76742` for DeepSeek V4 Pro and `err_9d8f76e2` for DeepSeek Flash. The local installer was implemented in the Codex session after those readiness failures.

## Reachable host provisioning

Using the installer from revision `14320e14`, the owner Mac installed the verified cached macOS arm64 archive. Legion, OMEN, and Ubuntu Proxmox each installed the pinned Linux x86_64 musl archive with SHA-256 `44aa460c4827d206d11405c652832c9f7082edccfbc3a9f15a69a851e8a9e8b4`. All three remote hosts passed a second install with `--offline`, then resolved `rtk` on noninteractive SSH PATH and returned `rtk 1.2.1`. The owner Mac resolved the same version on its local shell PATH. Zen timed out during SSH banner exchange. No live harness configuration was changed. The SSH environment observations do not establish service environment or hook coverage.

# Verification

On macOS arm64, an isolated prefix installed the official archive offline and returned `rtk 1.2.1`. A repeat install preserved the binary inode. A corrupt cached archive was rejected and the existing binary still executed. Deactivation removed the managed symlink. An unmanaged executable at the same path was preserved. Linux bootstrap passed `bash -n`. No remote bootstrap or active harness profile was exercised.

The approved OpenCode launcher reached both LiteLLM model routes but each readiness request failed with a server error. References were `err_8fc76742` for DeepSeek V4 Pro and `err_9d8f76e2` for DeepSeek Flash. The local installer was implemented in the Codex session after those readiness failures.

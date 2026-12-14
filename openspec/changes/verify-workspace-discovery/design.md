# Workspace rule verification

Use the shipped rules for policy and upstream manuals for command behavior. Run the documented HTTP example with local substitutes so verification does not require Docker, network traffic or access to any fleet host.

## Section research

### rules/docker-slim-all-containers.md

- Lines 1–22. Identify Dockerfile review and custom image selection before building. [desc](https://agentskills.io/skill-creation/optimizing-descriptions), [lint](https://github.com/hadolint/hadolint).
- Lines 23–30. Use a severity gate, exercise lazy paths and measure the real size change. [lint](https://github.com/hadolint/hadolint), [slim](https://github.com/slimtoolkit/slim), [build](https://docs.docker.com/build/building/best-practices/).
- Lines 31–36. Separate Dockerfile builds from published image references. [cf](https://developers.cloudflare.com/containers/platform-details/image-management/), [cflegacy](https://developers.cloudflare.com/containers/guides/local-dev/).
- Lines 37–45. Use one build and one HTTP probe, then publish the test port on loopback only. [slim](https://github.com/slimtoolkit/slim), [startup](https://docs.docker.com/reference/cli/docker/container/run/), [docker](https://docs.docker.com/engine/network/port-publishing/).
- Lines 46–60. Resolve the allocated host port, bound retries, reject redirects and compare byte counts. Scope cleanup to the captured container ID. [port](https://docs.docker.com/reference/cli/docker/container/port/), [curl](https://curl.se/docs/manpage.html), [mount](https://docs.docker.com/reference/cli/docker/image/inspect/), [shell](https://www.man7.org/linux/man-pages/man1/trap.1p.html).
- Lines 61–69. Use a separate CLI path and verify the actual workload. Treat the historical script as project-specific. [slim](https://github.com/slimtoolkit/slim), [startup](https://docs.docker.com/reference/cli/docker/container/run/).
- Lines 70–73. Recheck on image and base changes. [build](https://docs.docker.com/build/building/best-practices/).

### rules/repo-folder-hygiene.md

- Lines 1–22. Keep the local directory target separate from artifact ownership. [desc](https://agentskills.io/skill-creation/optimizing-descriptions), [ignore](https://git-scm.com/docs/gitignore).
- Lines 23–27. Group UI components and worker features by responsibility while retaining required entrypoints. [react](https://react.dev/learn/thinking-in-react).
- Lines 28–34. Check call sites and existing uncommitted work before retiring files. [index](https://git-scm.com/docs/git-status), [files](https://git-scm.com/docs/git-ls-files).
- Lines 35–42. Preserve reviewed artifacts and ignore specific disposable paths, including local environments. [ignore](https://git-scm.com/docs/gitignore), [vite](https://vite.dev/guide/env-and-mode), [playwright](https://playwright.dev/docs/test-snapshots).
- Lines 43–45. Explain ignore matches independently of whether a file is already tracked. [check](https://git-scm.com/docs/git-check-ignore), [ignore](https://git-scm.com/docs/gitignore).
- Lines 46–52. Compare tracked assets with worktree changes before cleanup. [files](https://git-scm.com/docs/git-ls-files), [index](https://git-scm.com/docs/git-status).
- Lines 53–58. Keep feature guidance consistent with the shared React stack. [react](https://react.dev/learn/thinking-in-react).

### rules/workstation-shared-provisioning-policy.md

- Lines 1–43. Identify reusable workstation provisioning and retain the current flow-style trigger list. [desc](https://agentskills.io/skill-creation/optimizing-descriptions), [yaml](https://yaml.org/spec/1.2.2/).
- Lines 44–57. Keep templates, user configuration and system service inputs under their local owner. [install](https://www.chezmoi.io/user-guide/templating/), [path](https://www.chezmoi.io/reference/source-state-attributes/), [apt](https://docs.npmjs.com/cli/v11/configuring-npm/npmrc).
- Lines 58–63. Distinguish reusable templates from host evidence and central service policy. [install](https://www.chezmoi.io/user-guide/templating/), [path](https://www.chezmoi.io/reference/source-state-attributes/).
- Lines 64–72. Separate mutable metadata and immutable cache content. Measure local hits and preserve independent runners. [repo](https://help.sonatype.com/en/repository-types.html), [proxy](https://www.rfc-editor.org/rfc/rfc9111.html), [xdg](https://specifications.freedesktop.org/basedir/latest/), [actions](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository).
- Lines 73–78. Keep the local binding and tunnel policies distinct. [docker](https://docs.docker.com/engine/network/port-publishing/), [cfT](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/).
- Lines 79–83. Preserve the selected desktop session and scope local access to supported hosts. [gnome](https://help.gnome.org/users/gnome-help/stable/sharing-desktop.html.en).
- Lines 84–91. Keep host-specific GPU mappings and local routing separate from customer workloads. [gpu](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/latest/cdi-support.html), [ollama](https://docs.ollama.com/faq), [litellm](https://docs.litellm.ai/docs/routing).
- Lines 92–97. Record recovery prerequisites before storage changes. [restore](https://restic.readthedocs.io/en/stable/050_restore.html), [zfs](https://openzfs.github.io/openzfs-docs/man/master/7/zpoolprops.7.html).
- Lines 98–107. Distinguish preload requirements and command shims for noninteractive callers. [mise](https://mise.jdx.dev/dev-tools/shims.html).
- Lines 108–111. Treat host profiles as local inputs and preserve explicit tuning values. [vm](https://docs.kernel.org/admin-guide/sysctl/vm.html), [gpu](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/latest/cdi-support.html).
- Lines 112–121. Retain TypeScript extensions and scope the interpreter exception to the tested LaunchAgent. [node](https://nodejs.org/api/typescript.html), [apple](https://developer.apple.com/documentation/technotes/tn3179-understanding-local-network-privacy), [daemons](https://developer.apple.com/library/archive/documentation/MacOSX/Conceptual/BPSystemStartup/Chapters/CreatingLaunchdJobs.html).
- Lines 122–127. Verify both scheduled jobs and the separate Netdata listener after provisioning. [daemons](https://developer.apple.com/library/archive/documentation/MacOSX/Conceptual/BPSystemStartup/Chapters/CreatingLaunchdJobs.html), [netdata](https://learn.netdata.cloud/docs/collecting-metrics/collectors-configuration).
- Lines 128–135. Check active swap without headers. Distinguish host baseline settings from conditional overrides. [zfs](https://openzfs.github.io/openzfs-docs/man/master/7/zpoolprops.7.html), [swap](https://man7.org/linux/man-pages/man8/swapon.8.html), [vm](https://docs.kernel.org/admin-guide/sysctl/vm.html), [systemd](https://www.freedesktop.org/software/systemd/man/latest/systemctl.html), [netdata](https://learn.netdata.cloud/docs/collecting-metrics/collectors-configuration).
- Lines 136–141. Require live verification before claiming host state or backup success. [swap](https://man7.org/linux/man-pages/man8/swapon.8.html), [pbs](https://pbs.proxmox.com/docs/backup-client.html), [daemons](https://developer.apple.com/library/archive/documentation/MacOSX/Conceptual/BPSystemStartup/Chapters/CreatingLaunchdJobs.html).
- Lines 142–149. Preserve the host recovery model, time source choice and local cache paths. [pbs](https://pbs.proxmox.com/docs/backup-client.html), [chrony](https://chrony-project.org/doc/4.7/chronyd.html), [nts](https://developers.cloudflare.com/time-services/nts/), [xdg](https://specifications.freedesktop.org/basedir/latest/).
- Lines 150–156. Verify each host against its own evidence before recording convergence. [index](https://git-scm.com/docs/git-status), [restore](https://restic.readthedocs.io/en/stable/050_restore.html).
- Lines 157–164. Separate hardware-specific limits from general kernel and metric semantics. [metrics](https://prometheus.io/docs/practices/instrumentation/), [psi](https://docs.kernel.org/accounting/psi.html), [governor](https://docs.kernel.org/admin-guide/mm/multigen_lru.html), [power](https://docs.kernel.org/power/powercap/powercap.html).
- Lines 165–169. Scope shared cache, telemetry and operator exceptions to supported hosts. [cache](https://turborepo.com/docs/core-concepts/remote-caching), [otel](https://opentelemetry.io/docs/specs/semconv/gen-ai/).
- Lines 170–175. Preserve transport boundaries, request identity and recovery checks. [mcp](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports), [jsonrpc](https://www.jsonrpc.org/specification).

### rules/github-actions-manual-only.md

- Lines 1–16. Expose manual dispatch as a policy decision in discovery. [desc](https://agentskills.io/skill-creation/optimizing-descriptions), [github](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow).
- Lines 17–24. Preserve local checks and independent scheduling as fleet defaults. [actions](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository).
- Lines 25–32. Keep unrelated workflows disabled and reconcile terminal results before restoration. [actions](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository), [disable](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows), [runs](https://docs.github.com/en/rest/actions/workflow-runs).
- Lines 33–46. Check default branch presence, requested ref and actual commit identity. [github](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow), [runs](https://docs.github.com/en/rest/actions/workflow-runs).
- Lines 47–59. Keep mandatory checks and retain redacted outcome evidence. [runs](https://docs.github.com/en/rest/actions/workflow-runs).

### tests/workspace-discovery.test.mjs

- Lines 1–27. Read shipped rule text and check scope, host diagnostics and policy safeguards. [test](https://nodejs.org/api/test.html), [desc](https://agentskills.io/skill-creation/optimizing-descriptions).
- Lines 28–54. Execute the shipped Bash sample with stand-ins and no external command lookup. [exec](https://nodejs.org/api/child_process.html), [shell](https://www.man7.org/linux/man-pages/man1/trap.1p.html).
- Lines 55–66. Check the successful path, loopback binding and failure before image creation. [docker](https://docs.docker.com/engine/network/port-publishing/), [lint](https://github.com/hadolint/hadolint), [test](https://nodejs.org/api/test.html).
- Lines 67–73. Reject redirects, errors and image growth while cleaning up the owned test container. [curl](https://curl.se/docs/manpage.html), [mount](https://docs.docker.com/reference/cli/docker/image/inspect/), [test](https://nodejs.org/api/test.html).

## External boundary

The provider and host names, target allocation, exception lists, workflow permissions and historical measurements come from local policy. No live builds, host changes, registry pushes or workflow dispatches were performed.
